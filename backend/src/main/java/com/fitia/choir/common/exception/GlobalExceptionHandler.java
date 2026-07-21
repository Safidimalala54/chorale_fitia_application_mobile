package com.fitia.choir.common.exception;

import java.net.URI;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

import com.fitia.choir.auth.exception.InvalidRefreshTokenException;
import com.fitia.choir.auth.exception.RateLimitException;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    ProblemDetail handleNotFound(ResourceNotFoundException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
        problem.setTitle("Ressource introuvable");
        problem.setType(URI.create("https://fitia.app/problems/resource-not-found"));
        return problem;
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalidArgument(IllegalArgumentException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, exception.getMessage());
        problem.setTitle("Paramètre invalide");
        problem.setType(URI.create("https://fitia.app/problems/invalid-parameter"));
        return problem;
    }

    @ExceptionHandler(ConflictException.class)
    ProblemDetail handleConflict(ConflictException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
        problem.setTitle("Opération impossible");
        problem.setType(URI.create("https://fitia.app/problems/conflict"));
        return problem;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail handleValidation(MethodArgumentNotValidException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "Certains champs sont invalides.");
        problem.setTitle("Validation impossible");
        problem.setType(URI.create("https://fitia.app/problems/validation"));
        Map<String, String> errors = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors()
                .forEach(error -> errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
        problem.setProperty("errors", errors);
        return problem;
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ProblemDetail handleConstraintViolation(ConstraintViolationException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, exception.getMessage());
        problem.setTitle("Validation impossible");
        problem.setType(URI.create("https://fitia.app/problems/validation"));
        return problem;
    }

    @ExceptionHandler({BadCredentialsException.class, InvalidRefreshTokenException.class})
    ProblemDetail handleUnauthorized(RuntimeException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, exception.getMessage());
        problem.setTitle("Authentification refusée");
        problem.setType(URI.create("https://fitia.app/problems/authentication"));
        return problem;
    }

    @ExceptionHandler(RateLimitException.class)
    ResponseEntity<ProblemDetail> handleRateLimit(RateLimitException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, exception.getMessage());
        problem.setTitle("Trop de tentatives");
        problem.setType(URI.create("https://fitia.app/problems/rate-limit"));
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, Long.toString(exception.getRetryAfterSeconds()))
                .body(problem);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ProblemDetail handleUploadTooLarge(MaxUploadSizeExceededException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.PAYLOAD_TOO_LARGE,
                "Le fichier dépasse la taille maximale autorisée.");
        problem.setTitle("Fichier trop volumineux");
        problem.setType(URI.create("https://fitia.app/problems/upload-too-large"));
        return problem;
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail handleDataConflict(DataIntegrityViolationException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "Une donnée équivalente existe déjà ou la ressource est encore utilisée.");
        problem.setTitle("Conflit de données");
        problem.setType(URI.create("https://fitia.app/problems/data-conflict"));
        return problem;
    }

    @ExceptionHandler(IOException.class)
    ProblemDetail handleStorageFailure(IOException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
                "Le stockage des médias est temporairement indisponible.");
        problem.setTitle("Stockage indisponible");
        problem.setType(URI.create("https://fitia.app/problems/storage-unavailable"));
        return problem;
    }
}
