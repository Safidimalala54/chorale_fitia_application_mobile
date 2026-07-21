package com.fitia.choir.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI fitiaOpenApi() {
        return new OpenAPI().info(new Info()
                .title("FITIA Chorale API")
                .description("API publique et d'administration de l'application FITIA Chorale")
                .version("0.1.0")
                .contact(new Contact().name("FITIA")));
    }
}

