package tel.profile.demo;

import tel.profile.dto.MonthlySummaryRow;
import tel.profile.service.JdbcMonthlySummaryService;
import tel.profile.service.MonthlySummaryService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class MonthlySummaryDemo {

    public static void main(String[] args) throws Exception {
        if (args.length == 1 && "--mock".equals(args[0])) {
            printMock();
            return;
        }

        if (args.length != 4) {
            System.err.println("Usage:");
            System.err.println("  java tel.profile.demo.MonthlySummaryDemo <book> <bank_code> <from> <to>");
            System.err.println("  java tel.profile.demo.MonthlySummaryDemo --mock");
            System.exit(1);
        }

        String url = System.getenv("TEL_DB_URL");
        String user = System.getenv("TEL_DB_USER");
        String password = System.getenv("TEL_DB_PASSWORD");

        if (isBlank(url) || isBlank(user) || password == null) {
            System.err.println("Missing env: TEL_DB_URL, TEL_DB_USER, TEL_DB_PASSWORD");
            System.exit(2);
        }

        String book = args[0];
        String bankCode = args[1];
        String from = args[2];
        String to = args[3];

        MonthlySummaryService service = new JdbcMonthlySummaryService(url, user, password);
        List<MonthlySummaryRow> rows = service.listMonthlySummary(
                book,
                bankCode,
                LocalDate.parse(from),
                LocalDate.parse(to)
        );

        System.out.println(toJson(book, bankCode, from, to, rows));
    }

    private static void printMock() {
        List<MonthlySummaryRow> rows = List.of(
                new MonthlySummaryRow(
                        "2025-01",
                        new BigDecimal("120000"),
                        new BigDecimal("85000"),
                        new BigDecimal("35000"),
                        42
                )
        );

        System.out.println(toJson(
                "cashbook_main",
                "SinoPac",
                "2025-01-01",
                "2025-12-31",
                rows
        ));
    }

    private static String toJson(
            String book,
            String bankCode,
            String from,
            String to,
            List<MonthlySummaryRow> rows
    ) {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"book\":\"").append(escape(book)).append("\",");
        sb.append("\"bank_code\":\"").append(escape(bankCode)).append("\",");
        sb.append("\"from\":\"").append(escape(from)).append("\",");
        sb.append("\"to\":\"").append(escape(to)).append("\",");
        sb.append("\"rows\":[");
        for (int i = 0; i < rows.size(); i++) {
            MonthlySummaryRow r = rows.get(i);
            if (i > 0) {
                sb.append(",");
            }
            sb.append("{");
            sb.append("\"month\":\"").append(escape(r.month())).append("\",");
            sb.append("\"inflow\":").append(r.inflow()).append(",");
            sb.append("\"outflow\":").append(r.outflow()).append(",");
            sb.append("\"net\":").append(r.net()).append(",");
            sb.append("\"txn_count\":").append(r.txnCount());
            sb.append("}");
        }
        sb.append("]}");
        return sb.toString();
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}