package com.rms.repository;

import com.rms.model.Candidate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CandidateRepository extends JpaRepository<Candidate, String>,
        JpaSpecificationExecutor<Candidate> {

    // JPQL: search by keyword across name, email, jobRole
    @Query("SELECT c FROM Candidate c WHERE (" +
           "LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(c.jobRole) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    List<Candidate> findByKeyword(@Param("keyword") String keyword);

    // JPQL: search by skill substring in comma-separated TEXT
    @Query("SELECT c FROM Candidate c WHERE " +
           "LOWER(c.skills) LIKE LOWER(CONCAT('%', :skill, '%'))")
    List<Candidate> findBySkillsContaining(@Param("skill") String skill);

    // JPQL: search by job role
    @Query("SELECT c FROM Candidate c WHERE " +
           "LOWER(c.jobRole) LIKE LOWER(CONCAT('%', :role, '%'))")
    List<Candidate> findByJobRole(@Param("role") String role);

    // Combined candidates
    @Query("SELECT c FROM Candidate c ORDER BY c.createdAt DESC")
    List<Candidate> findAllCandidates();

    @Query("SELECT c FROM Candidate c WHERE c.resumeUrl IS NOT NULL ORDER BY c.createdAt DESC")
    List<Candidate> findAllCandidatesWithResumes();
}
