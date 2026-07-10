package com.rms.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import jakarta.annotation.PostConstruct;

@Service
public class DatabaseInitService {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void initDatabase() {
        System.out.println("[DB INIT] Starting database migrations...");

        // 1. Add new columns to users table
        String[] userCols = {
            "employee_id TEXT",
            "department TEXT",
            "designation TEXT",
            "photo_url TEXT",
            "personal_target REAL DEFAULT 0.0",
            "personal_admission_target INTEGER DEFAULT 0",
            "company_target REAL DEFAULT 0.0",
            "total_admissions INTEGER DEFAULT 0"
        };

        for (String colDef : userCols) {
            String colName = colDef.split(" ")[0];
            try {
                jdbcTemplate.execute("ALTER TABLE users ADD COLUMN " + colDef);
                System.out.println("[DB INIT] Added column " + colName + " to users table.");
            } catch (Exception e) {
                // Column likely already exists
            }
        }

        // 2. Drop old SQLite-type tables if they have text timestamps, and recreate with proper PostgreSQL types
        try {
            // Drop old tables to migrate to PostgreSQL native schema types
            jdbcTemplate.execute("DROP TABLE IF EXISTS weekly_reviews CASCADE");
            jdbcTemplate.execute("DROP TABLE IF EXISTS monthly_reviews CASCADE");
            
            jdbcTemplate.execute(
                "CREATE TABLE weekly_reviews (" +
                "id VARCHAR(36) PRIMARY KEY, " +
                "user_id VARCHAR(36) NOT NULL, " +
                "week_start_date VARCHAR(15) NOT NULL, " +
                "week_end_date VARCHAR(15) NOT NULL, " +
                "this_week_checklist INTEGER DEFAULT 0, " +
                "this_week_admissions INTEGER DEFAULT 0, " +
                "this_week_collection DOUBLE PRECISION DEFAULT 0.0, " +
                "next_week_checklist INTEGER DEFAULT 0, " +
                "next_week_admissions INTEGER DEFAULT 0, " +
                "next_week_collection DOUBLE PRECISION DEFAULT 0.0, " +
                "created_at TIMESTAMP, " +
                "updated_at TIMESTAMP, " +
                "FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE" +
                ")"
            );
            System.out.println("[DB INIT] Created weekly_reviews table with PostgreSQL types.");
        } catch (Exception e) {
            System.err.println("[DB INIT] Error creating weekly_reviews table: " + e.getMessage());
        }

        // 3. Create monthly_reviews table
        try {
            jdbcTemplate.execute(
                "CREATE TABLE monthly_reviews (" +
                "id VARCHAR(36) PRIMARY KEY, " +
                "user_id VARCHAR(36) NOT NULL, " +
                "month VARCHAR(15) NOT NULL, " +
                "this_month_checklist INTEGER DEFAULT 0, " +
                "this_month_admissions INTEGER DEFAULT 0, " +
                "this_month_collection DOUBLE PRECISION DEFAULT 0.0, " +
                "next_month_checklist INTEGER DEFAULT 0, " +
                "next_month_admissions INTEGER DEFAULT 0, " +
                "next_month_collection DOUBLE PRECISION DEFAULT 0.0, " +
                "created_at TIMESTAMP, " +
                "updated_at TIMESTAMP, " +
                "FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE" +
                ")"
            );
            System.out.println("[DB INIT] Created monthly_reviews table with PostgreSQL types.");
        } catch (Exception e) {
            System.err.println("[DB INIT] Error creating monthly_reviews table: " + e.getMessage());
        }

        System.out.println("[DB INIT] Database migrations completed.");
    }
}
