package et.kupa.common;

import org.springframework.http.HttpStatus;

public final class Phones {
    private Phones() {
    }

    /** Returns the number as +countrycode digits. Local Ethiopian forms (09.., 07..) become +251. */
    public static String normalize(String raw) {
        String digits = raw == null ? "" : raw.replaceAll("[\\s\\-()]", "");
        if (digits.matches("0[79]\\d{8}")) {
            digits = "251" + digits.substring(1);
        }
        if (digits.startsWith("+")) {
            digits = digits.substring(1);
        }
        if (!digits.matches("[1-9]\\d{8,14}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid phone number");
        }
        return "+" + digits;
    }
}
