package me.razorblack.flow_backend.persistence.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.ColumnTransformer;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "execution_events")
public class ExecutionEventEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "execution_id", nullable = false)
    private UUID executionId;

    @Column(name = "event_type", nullable = false)
    private String eventType;

    @Column(name = "data_json", columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String dataJson;

    @Column(name = "created_at")
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public void setExecutionId(UUID executionId) {
        this.executionId = executionId;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public void setDataJson(String dataJson) {
        this.dataJson = dataJson;
    }
}

