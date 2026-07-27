import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 8, fontFamily: "Helvetica" },
  header: { marginBottom: 12 },
  brand: { fontSize: 14, fontWeight: 700, color: "#0f3d3e" },
  title: { fontSize: 11, fontWeight: 700, marginTop: 6 },
  subtitle: { fontSize: 9, color: "#555", marginTop: 2 },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, marginBottom: 12 },
  card: { borderWidth: 1, borderColor: "#ddd", borderRadius: 4, padding: 6, minWidth: 90 },
  cardLabel: { fontSize: 7, color: "#666" },
  cardValue: { fontSize: 10, fontWeight: 700, marginTop: 2 },
  table: { display: "flex", width: "100%", borderWidth: 1, borderColor: "#ddd" },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#eee" },
  headerRow: { flexDirection: "row", backgroundColor: "#0f3d3e", color: "white" },
  cell: { padding: 4, borderRightWidth: 1, borderRightColor: "#eee" },
  cellText: { fontSize: 7.5 },
  footer: { position: "absolute", bottom: 16, left: 28, right: 28, fontSize: 7, color: "#999", textAlign: "center" },
});

export interface ReportColumn {
  header: string;
  width: number;
  align?: "left" | "right" | "center";
}

export interface ReportSummaryCard {
  label: string;
  value: string;
}

export function GenericTableDocument({
  brandTitle = "Evolui Finance",
  title,
  subtitle,
  summaryCards,
  columns,
  rows,
  landscape,
}: {
  brandTitle?: string;
  title: string;
  subtitle: string;
  summaryCards?: ReportSummaryCard[];
  columns: ReportColumn[];
  rows: string[][];
  landscape?: boolean;
}) {
  return (
    <Document>
      <Page size="A4" orientation={landscape ? "landscape" : "portrait"} style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>{brandTitle}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {summaryCards && summaryCards.length > 0 && (
          <View style={styles.cards}>
            {summaryCards.map((c) => (
              <View key={c.label} style={styles.card}>
                <Text style={styles.cardLabel}>{c.label}</Text>
                <Text style={styles.cardValue}>{c.value}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.table}>
          <View style={styles.headerRow} fixed>
            {columns.map((col) => (
              <View key={col.header} style={[styles.cell, { width: `${col.width}%` }]}>
                <Text style={[styles.cellText, { fontWeight: 700, color: "white" }]}>{col.header}</Text>
              </View>
            ))}
          </View>
          {rows.map((row, i) => (
            <View key={i} style={styles.row} wrap={false}>
              {row.map((value, j) => (
                <View
                  key={j}
                  style={[
                    styles.cell,
                    { width: `${columns[j]?.width ?? 10}%` },
                    columns[j]?.align === "right" ? { alignItems: "flex-end" } : {},
                  ]}
                >
                  <Text style={styles.cellText}>{value}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <Text
          style={styles.footer}
          render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  );
}
