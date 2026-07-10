package com.rms.service;

import com.rms.dto.LoginRequest;
import com.rms.dto.LoginResponse;
import com.rms.dto.RegisterRequest;
import com.rms.model.User;
import com.rms.repository.UserRepository;
import com.rms.security.JwtUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private UserDetailsService userDetailsService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public LoginResponse register(RegisterRequest request) {
        logger.info("[AUTH] Registering user: {}", request.getEmail());
        
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already registered: " + request.getEmail());
        }

        final String id = UUID.randomUUID().toString();
        final String name = request.getName();
        final String email = request.getEmail();
        final String password = passwordEncoder.encode(request.getPassword());
        
        // Default role is HR_RECRUITER if not specified
        final String role = (request.getRole() != null && !request.getRole().isBlank()) 
                           ? request.getRole() : "HR_RECRUITER";

        logger.info("Registering new user: {} with role: {}", email, role);

        try {
            String sql = "INSERT INTO users (id, name, email, password, role, employee_id, department, designation, photo_url, personal_target, personal_admission_target, company_target, total_admissions, staff_category, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)";
            jdbcTemplate.execute((java.sql.Connection conn) -> {
                try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                    ps.setString(1, id);
                    ps.setString(2, name);
                    ps.setString(3, email);
                    ps.setString(4, password);
                    ps.setString(5, role);
                    ps.setString(6, request.getEmployeeId());
                    ps.setString(7, request.getDepartment());
                    ps.setString(8, request.getDesignation());
                    ps.setString(9, request.getPhotoUrl());
                    ps.setDouble(10, request.getPersonalTarget());
                    ps.setInt(11, request.getPersonalAdmissionTarget());
                    ps.setDouble(12, request.getCompanyTarget());
                    ps.setInt(13, request.getTotalAdmissions());
                    ps.setString(14, request.getStaffCategory() != null ? request.getStaffCategory() : "checklist");
                    ps.execute();
                }
                return null;
            });
            // Update company-wide targets globally for everyone to keep them synced
            jdbcTemplate.update("UPDATE users SET company_target = ?, total_admissions = ?", request.getCompanyTarget(), request.getTotalAdmissions());
            logger.info("[AUTH] User inserted successfully and global targets updated: {}", email);
        } catch (Exception e) {
            logger.error("[AUTH] FATAL ERROR during registration for {}: {}", email, e.getMessage());
            throw new RuntimeException("Database error during registration: " + e.getMessage());
        }

        User saved = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found after save"));

        UserDetails userDetails = userDetailsService.loadUserByUsername(saved.getEmail());
        String token = jwtUtil.generateToken(userDetails, saved.getRole());

        return LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .userId(saved.getId())
                .name(saved.getName())
                .email(saved.getEmail())
                .role(saved.getRole())
                .employeeId(saved.getEmployeeId())
                .department(saved.getDepartment())
                .designation(saved.getDesignation())
                .photoUrl(saved.getPhotoUrl())
                .personalTarget(saved.getPersonalTarget())
                .personalAdmissionTarget(saved.getPersonalAdmissionTarget())
                .companyTarget(saved.getCompanyTarget())
                .totalAdmissions(saved.getTotalAdmissions())
                .staffCategory(saved.getStaffCategory())
                .build();
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadCredentialsException("Invalid email or password");
        }

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtUtil.generateToken(userDetails, user.getRole());

        return LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .userId(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .employeeId(user.getEmployeeId())
                .department(user.getDepartment())
                .designation(user.getDesignation())
                .photoUrl(user.getPhotoUrl())
                .personalTarget(user.getPersonalTarget())
                .personalAdmissionTarget(user.getPersonalAdmissionTarget())
                .companyTarget(user.getCompanyTarget())
                .totalAdmissions(user.getTotalAdmissions())
                .staffCategory(user.getStaffCategory())
                .build();
    }

    public void changePassword(String email, String currentPassword, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("User not found"));

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new BadCredentialsException("Invalid current password");
        }

        final String encodedPassword = passwordEncoder.encode(newPassword);
        final String finalEmail = email;
        String sql = "UPDATE users SET password = ? WHERE email = ?";
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, encodedPassword);
                ps.setString(2, finalEmail);
                ps.execute();
            }
            return null;
        });
    }

    public java.util.List<User> getAllHRUsers() {
        // Use JPA for reading, it's safer and should work fine with Strings
        return userRepository.findAll().stream()
                .filter(u -> !"ADMIN".equalsIgnoreCase(u.getRole()))
                .toList();
    }

    public void deleteUser(String id) {
        if (!userRepository.existsById(id)) {
            throw new java.util.NoSuchElementException("User not found with id: " + id);
        }
        jdbcTemplate.execute("DELETE FROM users WHERE id = '" + id + "'");
    }

    public void updateUser(String id, RegisterRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new java.util.NoSuchElementException("User not found with id: " + id));

        String sql = "UPDATE users SET name = ?, email = ?, role = ?, employee_id = ?, department = ?, designation = ?, photo_url = ?, personal_target = ?, personal_admission_target = ?, company_target = ?, total_admissions = ?, staff_category = ?" + 
                     (request.getPassword() != null && !request.getPassword().isBlank() ? ", password = ?" : "") + 
                     " WHERE id = ?";

        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, request.getName());
                ps.setString(2, request.getEmail());
                ps.setString(3, request.getRole() != null ? request.getRole() : "HR_RECRUITER");
                ps.setString(4, request.getEmployeeId());
                ps.setString(5, request.getDepartment());
                ps.setString(6, request.getDesignation());
                ps.setString(7, request.getPhotoUrl());
                ps.setDouble(8, request.getPersonalTarget());
                ps.setInt(9, request.getPersonalAdmissionTarget());
                ps.setDouble(10, request.getCompanyTarget());
                ps.setInt(11, request.getTotalAdmissions());
                ps.setString(12, request.getStaffCategory() != null ? request.getStaffCategory() : "checklist");
                
                if (request.getPassword() != null && !request.getPassword().isBlank()) {
                    ps.setString(13, passwordEncoder.encode(request.getPassword()));
                    ps.setString(14, id);
                } else {
                    ps.setString(13, id);
                }
                ps.execute();
            }
            return null;
        });
        // Update company-wide targets globally for everyone to keep them synced
        jdbcTemplate.update("UPDATE users SET company_target = ?, total_admissions = ?", request.getCompanyTarget(), request.getTotalAdmissions());
    }

    public User getProfile(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new java.util.NoSuchElementException("User not found with email: " + email));
    }

    public void updateGlobalTargets(double companyTarget, int totalAdmissions) {
        jdbcTemplate.update("UPDATE users SET company_target = ?, total_admissions = ?", companyTarget, totalAdmissions);
    }

    public void updateSelfProfile(String email, java.util.Map<String, String> payload) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new java.util.NoSuchElementException("User not found with email: " + email));

        String sql = "UPDATE users SET name = ?, department = ?, designation = ?, photo_url = ? WHERE email = ?";
        final String finalEmail = email;
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, payload.getOrDefault("name", user.getName()));
                ps.setString(2, payload.getOrDefault("department", user.getDepartment()));
                ps.setString(3, payload.getOrDefault("designation", user.getDesignation()));
                ps.setString(4, payload.getOrDefault("photoUrl", user.getPhotoUrl()));
                ps.setString(5, finalEmail);
                ps.execute();
            }
            return null;
        });
    }
}
