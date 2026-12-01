import "server-only";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { LetterAssets } from "./assets";
import type { LetterDoc } from "./types";

/**
 * PDF RENDERER — draws a LetterDoc as an A4 PDF.
 * Uses the built-in "Times" font, like the Faculty Advisor's sample letter.
 */

const s = StyleSheet.create({
  page: { paddingTop: 28, paddingBottom: 36, paddingHorizontal: 48, fontFamily: "Times-Roman", fontSize: 11, lineHeight: 1.3 },
  banner: { width: "100%" },
  chapter: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    textAlign: "center",
    color: "#0b2545",
    letterSpacing: 1,
    marginTop: 3,
    paddingBottom: 3,
    borderBottomWidth: 1.5,
    borderBottomColor: "#0b2545",
  },
  blockTitle: { fontFamily: "Times-Bold", marginTop: 8 },
  bold: { fontFamily: "Times-Bold" },
  para: { marginTop: 6, textAlign: "justify" },
  table: { marginTop: 8, borderTopWidth: 0.8, borderLeftWidth: 0.8, borderColor: "#000" },
  row: { flexDirection: "row" },
  headCell: { backgroundColor: "#dbeaf5", fontFamily: "Times-Bold" },
  cell: { borderRightWidth: 0.8, borderBottomWidth: 0.8, borderColor: "#000", paddingHorizontal: 4, paddingVertical: 3, fontSize: 10.5 },
  sigRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 4 },
  sigBlock: { marginRight: 36, marginTop: 6, minWidth: 140 },
  sigImage: { height: 34, objectFit: "contain", objectPosition: "left", marginBottom: 2, width: 120 },
  verify: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 8,
    borderTopWidth: 0.6,
    borderTopColor: "#777",
    borderTopStyle: "dashed",
    fontSize: 9,
  },
  qr: { width: 62, height: 62, marginRight: 10 },
});

function LetterPdf({ doc, assets }: { doc: LetterDoc; assets: LetterAssets }) {
  const totalWidth = doc.table.columns.reduce((sum, c) => sum + c.width, 0);
  const colStyle = (i: number) => ({
    width: `${(doc.table.columns[i].width / totalWidth) * 100}%`,
    textAlign: doc.table.columns[i].align === "center" ? ("center" as const) : ("left" as const),
  });

  return (
    <Document title={doc.subject} author="ISHRAE Student Chapter, GVPCE" subject={`Ref ${doc.referenceNo}`}>
      <Page size="A4" style={s.page}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF images have no alt text */}
        <Image src={{ data: assets.banner, format: "png" }} style={s.banner} />
        <Text style={s.chapter}>ISHRAE STUDENT CHAPTER</Text>

        <Lines title="FROM:" lines={doc.from} />
        <Text style={{ marginTop: 8 }}>
          <Text style={s.bold}>Date: </Text>
          {doc.date}
        </Text>
        <Lines title="TO:" lines={doc.to} />
        {doc.cc.length > 0 && <Lines title="CC:" lines={doc.cc} />}

        <Text style={[s.bold, { marginTop: 10 }]}>{doc.salutation}</Text>
        <Text style={[s.bold, { marginTop: 6 }]}>{doc.subject}</Text>
        {doc.paragraphs.map((p, i) => (
          <Text key={i} style={s.para}>
            {p}
          </Text>
        ))}

        {/* Table */}
        <View style={s.table}>
          <View style={s.row} fixed>
            {doc.table.columns.map((c, i) => (
              <Text key={c.label} style={[s.cell, s.headCell, colStyle(i)]}>
                {c.label}
              </Text>
            ))}
          </View>
          {doc.table.rows.map((row, r) => (
            <View key={r} style={s.row} wrap={false}>
              {row.map((cell, i) => (
                <Text key={i} style={[s.cell, colStyle(i)]}>
                  {cell}
                </Text>
              ))}
            </View>
          ))}
          {doc.table.total && (
            <View style={s.row} wrap={false}>
              <Text style={[s.cell, s.bold, { width: `${(1 - doc.table.columns[doc.table.columns.length - 1].width / totalWidth) * 100}%`, textAlign: "right" }]}>
                {doc.table.total.label}
              </Text>
              <Text style={[s.cell, s.bold, colStyle(doc.table.columns.length - 1)]}>{doc.table.total.value}</Text>
            </View>
          )}
        </View>

        {/* Closing + signatures (kept together on one page) */}
        <View wrap={false}>
          <View style={{ marginTop: 12 }}>
            {doc.closing.map((line, i) => (line ? <Text key={i}>{line}</Text> : <View key={i} style={{ height: 8 }} />))}
          </View>
          <View style={s.sigRow}>
            {doc.signatures.map((sig, i) => {
              const img = sig.imagePath ? assets.signatures[sig.imagePath] : undefined;
              return (
                <View key={i} style={s.sigBlock}>
                  {sig.label ? <Text style={{ fontSize: 9, fontFamily: "Times-Italic" }}>{sig.label}</Text> : null}
                  {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF images have no alt text */}
                  {img ? <Image src={img} style={s.sigImage} /> : i > 0 ? <View style={{ height: 34 }} /> : null}
                  <Text>{sig.name}</Text>
                  {sig.titleLines.map((t, j) => (
                    <Text key={j}>{t}</Text>
                  ))}
                </View>
              );
            })}
          </View>

          <View style={s.verify}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF images have no alt text */}
            <Image src={{ data: assets.qr, format: "png" }} style={s.qr} />
            <View style={{ flex: 1 }}>
              {doc.verifiedBy ? <Text>{doc.verifiedBy}</Text> : null}
              {doc.approvalNote ? <Text style={{ marginTop: 2, fontFamily: "Times-Bold", color: "#14532d" }}>{doc.approvalNote}</Text> : null}
              <Text style={{ marginTop: 2 }}>Ref. No.: {doc.referenceNo}</Text>
              <Text style={{ marginTop: 2 }}>Scan the QR code or visit {assets.verifyUrl} to check this letter is genuine.</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

function Lines({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View>
      <Text style={s.blockTitle}>{title}</Text>
      {lines.map((l, i) => (
        <Text key={i}>{l}</Text>
      ))}
    </View>
  );
}

/** LetterDoc → PDF file (bytes). */
export async function renderLetterPdf(doc: LetterDoc, assets: LetterAssets): Promise<Buffer> {
  return renderToBuffer(<LetterPdf doc={doc} assets={assets} />);
}
