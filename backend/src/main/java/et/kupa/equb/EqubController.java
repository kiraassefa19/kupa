package et.kupa.equb;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import et.kupa.auth.AuthService;

@RestController
@RequestMapping("/api/v1")
class EqubController {
    record Create(@NotBlank @Size(max = 100) String name, @Min(100) @Max(1_000_000_000) long amountSantim,
            @NotNull Equb.Period period, @Min(2) @Max(100) int size) {
    }

    record Accept(@NotBlank String code) {
    }

    record Register(@NotBlank String code, @NotBlank String phone, @NotBlank @Size(max = 100) String name) {
    }

    record Start(@NotNull @FutureOrPresent LocalDate firstDueDate) {
    }

    record InviteCode(String code) {
    }

    private final EqubService equbs;

    EqubController(EqubService equbs) {
        this.equbs = equbs;
    }

    @PostMapping("/equbs")
    @ResponseStatus(HttpStatus.CREATED)
    EqubService.Summary create(@AuthenticationPrincipal Long userId, @Valid @RequestBody Create body) {
        return equbs.create(userId, body.name(), body.amountSantim(), body.period(), body.size());
    }

    @GetMapping("/equbs")
    List<EqubService.Summary> mine(@AuthenticationPrincipal Long userId) {
        return equbs.mine(userId);
    }

    @GetMapping("/equbs/{id}")
    EqubService.Detail detail(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return equbs.detail(id, userId);
    }

    @PostMapping("/equbs/{id}/invites")
    @ResponseStatus(HttpStatus.CREATED)
    InviteCode invite(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return new InviteCode(equbs.invite(id, userId));
    }

    @PostMapping("/invites/accept")
    EqubService.Summary accept(@AuthenticationPrincipal Long userId, @Valid @RequestBody Accept body) {
        return equbs.accept(userId, body.code());
    }

    @SecurityRequirements
    @PostMapping("/auth/invite")
    @ResponseStatus(HttpStatus.CREATED)
    AuthService.Signed register(@Valid @RequestBody Register body) {
        return equbs.register(body.code(), body.phone(), body.name());
    }

    @PostMapping("/equbs/{id}/members/{memberId}/approve")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void approve(@AuthenticationPrincipal Long userId, @PathVariable Long id, @PathVariable Long memberId) {
        equbs.approve(id, userId, memberId);
    }

    @DeleteMapping("/equbs/{id}/members/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void decline(@AuthenticationPrincipal Long userId, @PathVariable Long id, @PathVariable Long memberId) {
        equbs.decline(id, userId, memberId);
    }

    @PostMapping("/equbs/{id}/start")
    EqubService.RoundView start(@AuthenticationPrincipal Long userId, @PathVariable Long id,
            @Valid @RequestBody Start body) {
        return equbs.start(id, userId, body.firstDueDate());
    }
}
