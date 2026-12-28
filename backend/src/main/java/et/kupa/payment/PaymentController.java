package et.kupa.payment;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class PaymentController {
    record NewPayment(Long userId, @NotNull Payment.Method method, @Size(max = 100) String reference) {
    }

    record Reason(@NotBlank @Size(max = 200) String reason) {
    }

    private final PaymentService payments;

    PaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/rounds/{roundId}/payments")
    @ResponseStatus(HttpStatus.CREATED)
    PaymentService.View record(@AuthenticationPrincipal Long userId, @PathVariable Long roundId,
            @Valid @RequestBody NewPayment body) {
        return payments.record(roundId, userId, body.userId(), body.method(), body.reference());
    }

    @GetMapping("/rounds/{roundId}/payments")
    List<PaymentService.View> list(@AuthenticationPrincipal Long userId, @PathVariable Long roundId) {
        return payments.list(roundId, userId);
    }

    @PostMapping("/payments/{id}/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void confirm(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        payments.confirm(id, userId);
    }

    @PostMapping("/payments/{id}/reject")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reject(@AuthenticationPrincipal Long userId, @PathVariable Long id, @Valid @RequestBody Reason body) {
        payments.reject(id, userId, body.reason());
    }

    @PostMapping("/payments/{id}/reverse")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reverse(@AuthenticationPrincipal Long userId, @PathVariable Long id, @Valid @RequestBody Reason body) {
        payments.reverse(id, userId, body.reason());
    }
}
