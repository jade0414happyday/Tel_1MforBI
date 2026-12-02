package tel.profile.dto;

import java.math.BigDecimal;

public record MonthlySummaryRow(
        String month,
        BigDecimal inflow,
        BigDecimal outflow,
        BigDecimal net,
        int txnCount
) {
}