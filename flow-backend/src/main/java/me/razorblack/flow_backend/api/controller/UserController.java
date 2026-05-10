package me.razorblack.flow_backend.api.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import me.razorblack.flow_backend.common.api.ApiResponse;
import me.razorblack.flow_backend.persistence.entity.UserEntity;
import me.razorblack.flow_backend.security.CurrentUserProvider;
import me.razorblack.flow_backend.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {
    private final UserService userService;
    private final CurrentUserProvider currentUserProvider;

    public UserController(UserService userService, CurrentUserProvider currentUserProvider) {
        this.userService = userService;
        this.currentUserProvider = currentUserProvider;
    }

    @GetMapping("/me")
    public ApiResponse<Map<String, Object>> me() {
        UserEntity user = userService.me(currentUserProvider.userId());
        Map<String, Object> data = new HashMap<>();
        data.put("id", user.getId());
        data.put("email", user.getEmail());
        data.put("first_name", user.getFirstName());
        data.put("last_name", user.getLastName());
        data.put("avatar_url", user.getAvatarUrl());
        return ApiResponse.success(data);
    }

    @PatchMapping("/me")
    public ApiResponse<Map<String, Object>> update(@RequestBody UpdateProfileRequest request) {
        UserEntity user = userService.update(currentUserProvider.userId(), request.firstName(), request.lastName(), request.avatarUrl());
        Map<String, Object> data = new HashMap<>();
        data.put("id", user.getId());
        data.put("email", user.getEmail());
        data.put("first_name", user.getFirstName());
        data.put("last_name", user.getLastName());
        data.put("avatar_url", user.getAvatarUrl());
        return ApiResponse.success(data);
    }

    @PatchMapping("/me/password")
    public ApiResponse<Map<String, Object>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(currentUserProvider.userId(), request.currentPassword(), request.newPassword());
        return ApiResponse.success(Map.of("message", "Password updated successfully"));
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete() {
        userService.delete(currentUserProvider.userId());
    }

    public record UpdateProfileRequest(String firstName, String lastName, String avatarUrl) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 200) String newPassword
    ) {
    }
}

