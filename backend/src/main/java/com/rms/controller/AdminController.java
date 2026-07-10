package com.rms.controller;

import com.rms.model.User;
import com.rms.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    @Autowired
    private AuthService authService;

    /**
     * List all HR users (Recruiters and Managers).
     */
    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllHRUsers() {
        return ResponseEntity.ok(authService.getAllHRUsers());
    }

    /**
     * Delete an HR user by ID.
     */
    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteHRUser(@PathVariable String id) {
        try {
            authService.deleteUser(id);
            return ResponseEntity.ok(Map.of("message", "User deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Create a new staff user.
     */
    @PostMapping("/users")
    public ResponseEntity<?> createHRUser(@jakarta.validation.Valid @RequestBody com.rms.dto.RegisterRequest request) {
        try {
            com.rms.dto.LoginResponse response = authService.register(request);
            return ResponseEntity.status(201).body(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Update an existing staff user.
     */
    @PutMapping("/users/{id}")
    public ResponseEntity<?> updateHRUser(@PathVariable String id, @RequestBody com.rms.dto.RegisterRequest request) {
        try {
            authService.updateUser(id, request);
            return ResponseEntity.ok(Map.of("message", "User updated successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Autowired
    private com.cloudinary.Cloudinary cloudinary;

    /**
     * Upload a profile image to Cloudinary.
     */
    @PostMapping("/upload-photo")
    public ResponseEntity<?> uploadPhoto(@RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "File is empty"));
            }
            java.util.Map<String, Object> options = new java.util.HashMap<>();
            options.put("resource_type", "image");
            options.put("folder", "profile_photos");
            java.util.Map uploadResult = cloudinary.uploader().upload(file.getBytes(), options);
            String url = uploadResult.get("secure_url").toString();
            return ResponseEntity.ok(Map.of("url", url));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Upload failed: " + e.getMessage()));
        }
    }

    /**
     * Update company-wide target metrics globally.
     */
    @PutMapping("/global-targets")
    public ResponseEntity<?> updateGlobalTargets(@RequestBody Map<String, Object> payload) {
        try {
            double companyTarget = Double.parseDouble(payload.get("companyTarget").toString());
            int totalAdmissions = Integer.parseInt(payload.get("totalAdmissions").toString());
            authService.updateGlobalTargets(companyTarget, totalAdmissions);
            return ResponseEntity.ok(Map.of("message", "Global targets updated successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
