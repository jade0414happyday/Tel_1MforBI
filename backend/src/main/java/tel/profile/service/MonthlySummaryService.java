package tel.profile.service;

import tel.profile.dto.MonthlySummaryRow;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

public interface MonthlySummaryService {
    List<MonthlySummaryRow> listMonthlySummary(
            String book,
            String bankCode,
            LocalDate from,
            LocalDate to
    ) throws SQLException;
}