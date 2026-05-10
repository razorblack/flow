package me.razorblack.flow_backend.execution.node.handlers;

import me.razorblack.flow_backend.execution.node.NodeExecutionContext;
import me.razorblack.flow_backend.execution.node.NodeExecutionResult;
import me.razorblack.flow_backend.execution.node.NodeHandler;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.Map;

@Component
public class HttpNodeHandler implements NodeHandler {
    private final RestClient restClient;

    public HttpNodeHandler(RestClient restClient) {
        this.restClient = restClient;
    }

    @Override
    public String type() {
        return "http";
    }

    @Override
    public NodeExecutionResult execute(NodeExecutionContext context) {
        Map<String, Object> config = context.node().getConfig();
        String method = String.valueOf(config.getOrDefault("method", "GET"));
        String url = String.valueOf(config.get("url"));
        if (url == null || url.isBlank() || "null".equals(url)) {
            throw new IllegalArgumentException("http node requires config.url");
        }

        Object body = config.get("body");
        String responseBody = restClient.method(HttpMethod.valueOf(method.toUpperCase()))
                .uri(url)
                .contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .body(body)
                .retrieve()
                .body(String.class);

        Map<String, Object> output = new HashMap<>();
        output.put("responseBody", responseBody);
        return NodeExecutionResult.of(output, "HTTP node completed");
    }
}

