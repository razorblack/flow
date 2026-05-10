package me.razorblack.flow_backend.execution.node;

import me.razorblack.flow_backend.common.exception.BadRequestException;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class NodeHandlerRegistry {
    private final Map<String, NodeHandler> handlers = new HashMap<>();

    public NodeHandlerRegistry(List<NodeHandler> nodeHandlers) {
        for (NodeHandler handler : nodeHandlers) {
            handlers.put(handler.type(), handler);
        }
    }

    public NodeHandler get(String nodeType) {
        NodeHandler handler = handlers.get(nodeType);
        if (handler == null) {
            throw new BadRequestException("Unsupported node type: " + nodeType);
        }
        return handler;
    }
}

