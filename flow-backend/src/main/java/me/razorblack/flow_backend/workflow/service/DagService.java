package me.razorblack.flow_backend.workflow.service;

import me.razorblack.flow_backend.workflow.model.DagValidationResult;
import me.razorblack.flow_backend.workflow.model.WorkflowDag;
import me.razorblack.flow_backend.workflow.model.WorkflowEdge;
import me.razorblack.flow_backend.workflow.model.WorkflowNode;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class DagService {

    public DagValidationResult validate(WorkflowDag dag) {
        DagValidationResult result = new DagValidationResult(true);
        if (dag == null) {
            result.setValid(false);
            result.getErrors().add("DAG is required");
            return result;
        }

        Set<String> nodeIds = new HashSet<>();
        for (WorkflowNode node : dag.getNodes()) {
            if (node.getId() == null || node.getId().isBlank()) {
                result.getErrors().add("Node id is required");
                continue;
            }
            if (!nodeIds.add(node.getId())) {
                result.getErrors().add("Duplicate node id: " + node.getId());
            }
        }

        Map<String, List<String>> adjacency = new HashMap<>();
        Map<String, Integer> indegree = new HashMap<>();
        for (String nodeId : nodeIds) {
            adjacency.put(nodeId, new ArrayList<>());
            indegree.put(nodeId, 0);
        }

        for (WorkflowEdge edge : dag.getEdges()) {
            if (!nodeIds.contains(edge.getFrom())) {
                result.getErrors().add("Edge references missing source node: " + edge.getFrom());
            }
            if (!nodeIds.contains(edge.getTo())) {
                result.getErrors().add("Edge references missing target node: " + edge.getTo());
            }
            if (nodeIds.contains(edge.getFrom()) && nodeIds.contains(edge.getTo())) {
                adjacency.get(edge.getFrom()).add(edge.getTo());
                indegree.put(edge.getTo(), indegree.get(edge.getTo()) + 1);
            }
        }

        if (!result.getErrors().isEmpty()) {
            result.setValid(false);
            return result;
        }

        Queue<String> q = new ArrayDeque<>();
        indegree.forEach((id, deg) -> {
            if (deg == 0) {
                q.offer(id);
            }
        });

        int visited = 0;
        while (!q.isEmpty()) {
            String node = q.poll();
            visited++;
            for (String next : adjacency.get(node)) {
                int newDeg = indegree.get(next) - 1;
                indegree.put(next, newDeg);
                if (newDeg == 0) {
                    q.offer(next);
                }
            }
        }

        if (visited != nodeIds.size()) {
            result.setValid(false);
            result.getErrors().add("DAG contains a cycle");
        }

        return result;
    }

    public Map<String, WorkflowNode> nodesById(WorkflowDag dag) {
        Map<String, WorkflowNode> map = new HashMap<>();
        for (WorkflowNode node : dag.getNodes()) {
            map.put(node.getId(), node);
        }
        return map;
    }

    public Map<String, List<WorkflowEdge>> outgoingEdges(WorkflowDag dag) {
        Map<String, List<WorkflowEdge>> outgoing = new HashMap<>();
        for (WorkflowEdge edge : dag.getEdges()) {
            outgoing.computeIfAbsent(edge.getFrom(), k -> new ArrayList<>()).add(edge);
        }
        return outgoing;
    }

    public Map<String, Integer> indegree(WorkflowDag dag) {
        Map<String, Integer> indegree = new HashMap<>();
        for (WorkflowNode node : dag.getNodes()) {
            indegree.put(node.getId(), 0);
        }
        for (WorkflowEdge edge : dag.getEdges()) {
            indegree.put(edge.getTo(), indegree.getOrDefault(edge.getTo(), 0) + 1);
        }
        return indegree;
    }
}

