// Logging utility for the application
class Logger {
    constructor(moduleName) {
        this.moduleName = moduleName;
        this.logLevels = {
            DEBUG: 0,
            INFO: 1,
            WARN: 2,
            ERROR: 3
        };
        this.currentLevel = this.logLevels.INFO;
    }

    formatMessage(level, message) {
        const timestamp = new Date().toISOString();
        return `[${timestamp}] [${this.moduleName}] [${level}]: ${message}`;
    }

    debug(message) {
        if (this.currentLevel <= this.logLevels.DEBUG) {
            console.debug(this.formatMessage('DEBUG', message));
        }
    }

    info(message) {
        if (this.currentLevel <= this.logLevels.INFO) {
            console.info(this.formatMessage('INFO', message));
        }
    }

    warn(message) {
        if (this.currentLevel <= this.logLevels.WARN) {
            console.warn(this.formatMessage('WARN', message));
        }
    }

    error(message, error = null) {
        if (this.currentLevel <= this.logLevels.ERROR) {
            console.error(this.formatMessage('ERROR', message));
            if (error) {
                console.error(error);
            }
        }
    }

    // Log user actions
    logUserAction(userId, action, details) {
        this.info(`User ${userId} performed ${action}: ${JSON.stringify(details)}`);
    }

    // Log database operations
    logDatabaseOperation(operation, collection, documentId, details) {
        this.info(`Database ${operation} on ${collection}/${documentId}: ${JSON.stringify(details)}`);
    }
}

export default Logger;