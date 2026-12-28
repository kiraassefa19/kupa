package et.kupa.common;

import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

/** Every endpoint asks for the session token unless it is marked with an empty {@code @SecurityRequirements}. */
@Configuration
@OpenAPIDefinition(info = @Info(title = "Kupa API", version = "v1"),
        security = @SecurityRequirement(name = "session"))
@SecurityScheme(name = "session", type = SecuritySchemeType.HTTP, scheme = "bearer")
class OpenApiConfig {
}
