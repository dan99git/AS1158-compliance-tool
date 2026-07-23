# Use Node.js LTS Alpine as the base image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy application code
COPY . .

# Create a non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Set ownership of the application files
RUN chown -R nodejs:nodejs /app

# Create directory for stored files with proper permissions
RUN mkdir -p /app/stored_files && \
    chown -R nodejs:nodejs /app/stored_files

# Switch to non-root user
USER nodejs

# Expose the application port
EXPOSE 8090

# Set environment variables
ENV PORT=8090
ENV NODE_ENV=production

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8090/healthz || exit 1

# Start the application
CMD ["node", "server.js"]
