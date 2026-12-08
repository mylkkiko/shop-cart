export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly isOperational: boolean;

    constructor(statusCode: number, code: string, message: string, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = isOperational;
        this.name = "AppError";

        Error.captureStackTrace(this, this.constructor);
    }

    static from({ statusCode, code, message }: { statusCode: number; code: string; message: string }) {
        return new AppError(statusCode, code, message);
    }
}