package com.fitia.choir.auth.exception;

public class InvalidRefreshTokenException extends RuntimeException {

    public InvalidRefreshTokenException() {
        super("Le jeton de renouvellement est invalide ou expiré.");
    }
}
