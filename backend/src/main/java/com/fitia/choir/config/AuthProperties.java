package com.fitia.choir.config;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@ConfigurationProperties("app.auth")
@Validated
public class AuthProperties {

    @NotBlank
    private String issuer = "fitia-choir-api";
    private String secret;
    @Min(1)
    private long accessTokenMinutes = 15;
    @Min(1)
    private long refreshTokenDays = 7;
    @Min(1)
    private long rememberedRefreshTokenDays = 30;
    @Min(1)
    private int loginAttempts = 5;
    @Min(1)
    private long loginWindowMinutes = 15;
    private String bootstrapEmail = "";
    private String bootstrapPassword = "";

    public String getIssuer() { return issuer; }
    public void setIssuer(String issuer) { this.issuer = issuer; }
    public String getSecret() { return secret; }
    public void setSecret(String secret) { this.secret = secret; }
    public long getAccessTokenMinutes() { return accessTokenMinutes; }
    public void setAccessTokenMinutes(long accessTokenMinutes) { this.accessTokenMinutes = accessTokenMinutes; }
    public long getRefreshTokenDays() { return refreshTokenDays; }
    public void setRefreshTokenDays(long refreshTokenDays) { this.refreshTokenDays = refreshTokenDays; }
    public long getRememberedRefreshTokenDays() { return rememberedRefreshTokenDays; }
    public void setRememberedRefreshTokenDays(long rememberedRefreshTokenDays) { this.rememberedRefreshTokenDays = rememberedRefreshTokenDays; }
    public int getLoginAttempts() { return loginAttempts; }
    public void setLoginAttempts(int loginAttempts) { this.loginAttempts = loginAttempts; }
    public long getLoginWindowMinutes() { return loginWindowMinutes; }
    public void setLoginWindowMinutes(long loginWindowMinutes) { this.loginWindowMinutes = loginWindowMinutes; }
    public String getBootstrapEmail() { return bootstrapEmail; }
    public void setBootstrapEmail(String bootstrapEmail) { this.bootstrapEmail = bootstrapEmail; }
    public String getBootstrapPassword() { return bootstrapPassword; }
    public void setBootstrapPassword(String bootstrapPassword) { this.bootstrapPassword = bootstrapPassword; }
}
