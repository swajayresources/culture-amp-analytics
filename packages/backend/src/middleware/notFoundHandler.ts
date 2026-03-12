import { Request, Response, NextFunction } from 'express';

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Endpoint ${req.method} ${req.path} not found`,
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method,
    },
    suggestions: [
      'Check the URL for typos',
      'Ensure you are using the correct HTTP method',
      'Visit /api for available endpoints',
      'Check API documentation at /api-docs',
    ],
  });
};