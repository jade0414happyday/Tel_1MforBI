package tel.profile.service;

import tel.profile.dto.MonthlySummaryRow;

import java.sql.Connection;
import java.sql.Date;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public final class JdbcMonthlySummaryService implements MonthlySummaryService {

    private static final String SQL = """
        SELECT
            month,
            inflow,
            outflow,
            net,
            txn_count
        FROM v_monthly_summary
        WHERE book = ?
          AND bank_code = ?
          AND month >= DATE_FORMAT(?, '%Y-%m')
          AND month <= DATE_FORMAT(?, '%Y-%m')
        ORDER BY month
        """;

    private final String url;
    private final String user;
    private final String password;

    public JdbcMonthlySummaryService(String url, String user, String password) {
        this.url = url;
        this.user = user;
        this.password = password;
    }

    @Override
    public List<MonthlySummaryRow> listMonthlySummary(
            String book,
            String bankCode,
            LocalDate from,
            LocalDate to
    ) throws SQLException {
        List<MonthlySummaryRow> rows = new ArrayList<>();

        try (Connection conn = DriverManager.getConnection(url, user, password);
             PreparedStatement ps = conn.prepareStatement(SQL)) {

            ps.setString(1, book);
            ps.setString(2, bankCode);
            ps.setDate(3, Date.valueOf(from));
            ps.setDate(4, Date.valueOf(to));

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    rows.add(new MonthlySummaryRow(
                            rs.getString("month"),
                            rs.getBigDecimal("inflow"),
                            rs.getBigDecimal("outflow"),
                            rs.getBigDecimal("net"),
                            rs.getInt("txn_count")
                    ));
                }
            }
        }

        return rows;
    }
}