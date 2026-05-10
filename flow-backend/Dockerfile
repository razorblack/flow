# Multi-stage Dockerfile for FLOW Backend
# Stage 1: Build
FROM eclipse-temurin:17-jdk-alpine AS builder
WORKDIR /build

# Copy Maven wrapper and pom.xml
COPY mvnw .
COPY mvnw.cmd .
COPY .mvn .mvn
COPY pom.xml .

# Download dependencies (this layer is cached if pom.xml hasn't changed)
RUN chmod +x mvnw && ./mvnw dependency:resolve

# Copy source code
COPY src src

# Build the application
RUN ./mvnw clean package -DskipTests

# Stage 2: Runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1000 appuser && adduser -D -u 1000 -G appuser appuser

# Copy built JAR from builder stage
COPY --from=builder /build/target/flow-backend-0.0.1-SNAPSHOT.jar app.jar
RUN chown -R appuser:appuser /app

# Switch to non-root user
USER appuser

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

# Set environment variables with defaults
ENV FLOW_DB_URL=jdbc:postgresql://postgres:5432/flow_db
ENV FLOW_DB_USERNAME=postgres
ENV FLOW_DB_PASSWORD=postgres
ENV FLOW_SECURITY_SECRET=change-me-please-for-production
ENV FLOW_ACCESS_TOKEN_SECONDS=3600
ENV FLOW_REFRESH_TOKEN_DAYS=7
ENV SERVER_PORT=8080
ENV JAVA_OPTS="-Xmx512m -Xms256m"

# Run the application
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
