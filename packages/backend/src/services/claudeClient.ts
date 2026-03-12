import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/environment';
import { logger } from '../utils/logger';
import { createHash } from 'crypto';

export interface ClaudeRequestOptions {
  maxTokens?: number;
  temperature?: number;
  model?: string;
  timeout?: number;
  retries?: number;
  cacheKey?: string;
  cacheTTL?: number;
}

export interface ClaudeResponse {
  content: string;
  tokensUsed: {
    input: number;
    output: number;
  };
  cached: boolean;
  processingTime: number;
  model: string;
}

export class ClaudeAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public retryable: boolean = false,
    public originalError?: any
  ) {
    super(message);
    this.name = 'ClaudeAPIError';
  }
}

export class ClaudeClient {
  private client: Anthropic;
  private requestCount = 0;
  private errorCount = 0;
  private totalTokensUsed = 0;
  private cache = new Map<string, { data: ClaudeResponse; expires: number }>();

  constructor() {
    this.client = new Anthropic({
      apiKey: config.ANTHROPIC_API_KEY,
      maxRetries: 3,
      timeout: 60000, // 60 seconds
    });

    // Clean cache every hour
    setInterval(() => this.cleanCache(), 60 * 60 * 1000);
  }

  async generateCompletion(
    prompt: string,
    options: ClaudeRequestOptions = {}
  ): Promise<ClaudeResponse> {
    const startTime = Date.now();
    const {
      maxTokens = config.AI_MAX_TOKENS,
      temperature = config.AI_TEMPERATURE,
      model = config.AI_MODEL,
      timeout = 30000,
      retries = 2,
      cacheKey,
      cacheTTL = 3600000, // 1 hour default
    } = options;

    // Generate cache key if not provided
    const finalCacheKey = cacheKey || this.generateCacheKey(prompt, { maxTokens, temperature, model });

    // Check cache first
    if (finalCacheKey) {
      const cached = this.getFromCache(finalCacheKey);
      if (cached) {
        logger.info('Claude API cache hit', { cacheKey: finalCacheKey });
        return cached;
      }
    }

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        this.requestCount++;

        logger.info('Making Claude API request', {
          attempt: attempt + 1,
          maxTokens,
          temperature,
          model,
          promptLength: prompt.length,
          cacheKey: finalCacheKey,
        });

        const response = await Promise.race([
          this.client.messages.create({
            model: model,
            max_tokens: maxTokens,
            temperature: temperature,
            messages: [
              {
                role: 'user',
                content: prompt,
              },
            ],
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), timeout)
          ),
        ]);

        const processingTime = Date.now() - startTime;
        const content = response.content[0]?.type === 'text'
          ? response.content[0].text
          : '';

        const tokensUsed = {
          input: response.usage.input_tokens,
          output: response.usage.output_tokens,
        };

        this.totalTokensUsed += tokensUsed.input + tokensUsed.output;

        const result: ClaudeResponse = {
          content,
          tokensUsed,
          cached: false,
          processingTime,
          model: response.model,
        };

        // Cache successful response
        if (finalCacheKey) {
          this.setCache(finalCacheKey, result, cacheTTL);
        }

        logger.info('Claude API request successful', {
          tokensUsed,
          processingTime,
          responseLength: content.length,
          model: response.model,
        });

        return result;

      } catch (error: any) {
        lastError = error;
        this.errorCount++;

        const isRetryable = this.isRetryableError(error);
        const isLastAttempt = attempt === retries;

        logger.error('Claude API request failed', {
          attempt: attempt + 1,
          maxAttempts: retries + 1,
          error: error.message,
          isRetryable,
          statusCode: error.status,
        });

        if (!isRetryable || isLastAttempt) {
          break;
        }

        // Exponential backoff
        const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
        await this.sleep(delay);
      }
    }

    // If we get here, all attempts failed
    throw new ClaudeAPIError(
      `Claude API request failed after ${retries + 1} attempts: ${lastError?.message}`,
      (lastError as any)?.status,
      this.isRetryableError(lastError),
      lastError
    );
  }

  async generateStreamCompletion(
    prompt: string,
    options: ClaudeRequestOptions = {},
    onChunk?: (chunk: string) => void
  ): Promise<ClaudeResponse> {
    const startTime = Date.now();
    const {
      maxTokens = config.AI_MAX_TOKENS,
      temperature = config.AI_TEMPERATURE,
      model = config.AI_MODEL,
    } = options;

    try {
      this.requestCount++;

      logger.info('Making Claude API streaming request', {
        maxTokens,
        temperature,
        model,
        promptLength: prompt.length,
      });

      const stream = await this.client.messages.create({
        model: model,
        max_tokens: maxTokens,
        temperature: temperature,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        stream: true,
      });

      let fullContent = '';
      let inputTokens = 0;
      let outputTokens = 0;

      for await (const chunk of stream) {
        if (chunk.type === 'message_start') {
          inputTokens = chunk.message.usage.input_tokens;
        } else if (chunk.type === 'content_block_delta') {
          if (chunk.delta.type === 'text_delta') {
            const text = chunk.delta.text;
            fullContent += text;
            if (onChunk) {
              onChunk(text);
            }
          }
        } else if (chunk.type === 'message_delta') {
          outputTokens = chunk.usage.output_tokens;
        }
      }

      const processingTime = Date.now() - startTime;
      this.totalTokensUsed += inputTokens + outputTokens;

      const result: ClaudeResponse = {
        content: fullContent,
        tokensUsed: {
          input: inputTokens,
          output: outputTokens,
        },
        cached: false,
        processingTime,
        model,
      };

      logger.info('Claude API streaming request successful', {
        tokensUsed: result.tokensUsed,
        processingTime,
        responseLength: fullContent.length,
      });

      return result;

    } catch (error: any) {
      this.errorCount++;
      logger.error('Claude API streaming request failed', {
        error: error.message,
        statusCode: error.status,
      });

      throw new ClaudeAPIError(
        `Claude API streaming request failed: ${error.message}`,
        error.status,
        this.isRetryableError(error),
        error
      );
    }
  }

  private generateCacheKey(prompt: string, options: any): string {
    const data = JSON.stringify({ prompt, ...options });
    return createHash('sha256').update(data).digest('hex');
  }

  private getFromCache(key: string): ClaudeResponse | null {
    const cached = this.cache.get(key);
    if (cached && cached.expires > Date.now()) {
      return { ...cached.data, cached: true };
    }
    if (cached) {
      this.cache.delete(key);
    }
    return null;
  }

  private setCache(key: string, data: ClaudeResponse, ttl: number): void {
    this.cache.set(key, {
      data: { ...data, cached: false },
      expires: Date.now() + ttl,
    });
  }

  private cleanCache(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, value] of this.cache.entries()) {
      if (value.expires <= now) {
        this.cache.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      logger.info('Cleaned expired cache entries', { count: cleaned });
    }
  }

  private isRetryableError(error: any): boolean {
    if (!error) return false;

    const retryableStatusCodes = [429, 500, 502, 503, 504];
    const retryableErrorTypes = ['timeout', 'network', 'connection'];

    if (error.status && retryableStatusCodes.includes(error.status)) {
      return true;
    }

    const errorMessage = error.message?.toLowerCase() || '';
    return retryableErrorTypes.some(type => errorMessage.includes(type));
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Analytics methods
  getStats() {
    return {
      requestCount: this.requestCount,
      errorCount: this.errorCount,
      successRate: this.requestCount > 0 ? (this.requestCount - this.errorCount) / this.requestCount : 0,
      totalTokensUsed: this.totalTokensUsed,
      cacheSize: this.cache.size,
      averageTokensPerRequest: this.requestCount > 0 ? this.totalTokensUsed / this.requestCount : 0,
    };
  }

  resetStats() {
    this.requestCount = 0;
    this.errorCount = 0;
    this.totalTokensUsed = 0;
  }

  clearCache() {
    this.cache.clear();
    logger.info('Claude API cache cleared');
  }
}

// Singleton instance
export const claudeClient = new ClaudeClient();