FROM node:20-alpine
WORKDIR /app

# Copy project files
COPY . .

# Expose port 3000
EXPOSE 3000

# Start server (starts with zero secret keys)
CMD ["node", "server.js"]
