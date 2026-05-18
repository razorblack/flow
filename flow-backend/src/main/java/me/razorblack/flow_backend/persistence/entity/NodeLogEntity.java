package me.razorblack.flow_backend.persistence.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.ColumnTransformer;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "node_logs")
public class NodeLogEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "execution_id", nullable = false)
    private UUID executionId;

    @Column(name = "node_id", nullable = false)
    private String nodeId;

    @Column(name = "level", nullable = false)
    private String level;

    @Column(name = "message", nullable = false)
    private String message;

    @Column(name = "context_json", columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String contextJson;

    @Column(name = "created_at")
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public void setExecutionId(UUID executionId) {
        this.executionId = executionId;
    }

    public void setNodeId(String nodeId) {
        this.nodeId = nodeId;
    }

    public void setLevel(String level) {
        this.level = level;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public void setContextJson(String contextJson) {
        this.contextJson = contextJson;
    }
}

