import { Server as SocketIOServer } from 'socket.io';
import { Server } from 'http';
import { logger } from '../utils/logger';
import { config, derivedConfig } from './environment';
import { verifyToken } from '../middleware/auth';

export function setupWebSocket(server: Server): SocketIOServer {
  const io = new SocketIOServer(server, {
    cors: {
      origin: derivedConfig.cors.origins,
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware for WebSocket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = verifyToken(token);
      socket.data.user = {
        id: decoded.userId,
        email: decoded.email,
        organizationId: decoded.organizationId,
        role: decoded.role,
      };

      logger.info('WebSocket user authenticated', {
        userId: decoded.userId,
        socketId: socket.id,
      });

      next();
    } catch (error) {
      logger.error('WebSocket authentication failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        socketId: socket.id,
      });
      next(new Error('Authentication failed'));
    }
  });

  // Connection handling
  io.on('connection', (socket) => {
    const user = socket.data.user;

    logger.info('WebSocket client connected', {
      socketId: socket.id,
      userId: user.id,
      organizationId: user.organizationId,
    });

    // Join organization room for organization-wide broadcasts
    socket.join(`org:${user.organizationId}`);

    // Join user-specific room for direct messages
    socket.join(`user:${user.id}`);

    // Handle survey participation events
    socket.on('join-survey', (surveyId: string) => {
      socket.join(`survey:${surveyId}`);
      logger.info('User joined survey room', {
        userId: user.id,
        surveyId,
        socketId: socket.id,
      });

      // Notify others about user joining survey
      socket.to(`survey:${surveyId}`).emit('user-joined-survey', {
        userId: user.id,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('leave-survey', (surveyId: string) => {
      socket.leave(`survey:${surveyId}`);
      logger.info('User left survey room', {
        userId: user.id,
        surveyId,
        socketId: socket.id,
      });

      // Notify others about user leaving survey
      socket.to(`survey:${surveyId}`).emit('user-left-survey', {
        userId: user.id,
        timestamp: new Date().toISOString(),
      });
    });

    // Handle survey response submission events
    socket.on('survey-response-submitted', (data: { surveyId: string; responseId: string }) => {
      // Broadcast to survey managers and admins
      socket.to(`survey:${data.surveyId}`).emit('new-survey-response', {
        surveyId: data.surveyId,
        responseId: data.responseId,
        timestamp: new Date().toISOString(),
      });

      logger.info('Survey response submitted event', {
        userId: user.id,
        surveyId: data.surveyId,
        responseId: data.responseId,
      });
    });

    // Handle real-time analytics updates
    socket.on('subscribe-analytics', (surveyId: string) => {
      socket.join(`analytics:${surveyId}`);
      logger.info('User subscribed to analytics', {
        userId: user.id,
        surveyId,
        socketId: socket.id,
      });
    });

    socket.on('unsubscribe-analytics', (surveyId: string) => {
      socket.leave(`analytics:${surveyId}`);
      logger.info('User unsubscribed from analytics', {
        userId: user.id,
        surveyId,
        socketId: socket.id,
      });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info('WebSocket client disconnected', {
        socketId: socket.id,
        userId: user.id,
        reason,
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error('WebSocket error', {
        socketId: socket.id,
        userId: user.id,
        error: error.message,
      });
    });
  });

  // Helper functions to broadcast events
  const broadcastToOrganization = (organizationId: string, event: string, data: any) => {
    io.to(`org:${organizationId}`).emit(event, data);
  };

  const broadcastToSurvey = (surveyId: string, event: string, data: any) => {
    io.to(`survey:${surveyId}`).emit(event, data);
  };

  const broadcastAnalyticsUpdate = (surveyId: string, analytics: any) => {
    io.to(`analytics:${surveyId}`).emit('analytics-updated', {
      surveyId,
      analytics,
      timestamp: new Date().toISOString(),
    });
  };

  const notifyUser = (userId: string, event: string, data: any) => {
    io.to(`user:${userId}`).emit(event, data);
  };

  // Attach helper functions to io instance for use in other modules
  (io as any).broadcastToOrganization = broadcastToOrganization;
  (io as any).broadcastToSurvey = broadcastToSurvey;
  (io as any).broadcastAnalyticsUpdate = broadcastAnalyticsUpdate;
  (io as any).notifyUser = notifyUser;

  logger.info('WebSocket server initialized successfully');

  return io;
}