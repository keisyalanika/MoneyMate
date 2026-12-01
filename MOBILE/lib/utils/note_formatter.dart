final RegExp _promptPattern = RegExp(
  r'\b(coba|tolong|mohon|bantu|catat|catet|catatkan|please|dong)\b',
  caseSensitive: false,
);

/// Menyaring catatan transaksi agar prompt mentah dari AI (mis.
/// "coba catat dong tadi aku ...") tidak ditampilkan apa adanya.
String? cleanTransactionNote(dynamic raw) {
  final text = (raw ?? '').toString().replaceAll(RegExp(r'\s+'), ' ').trim();
  if (text.isEmpty) return null;
  if (text.length > 60) return null;
  if (_promptPattern.hasMatch(text)) return null;
  return text;
}
