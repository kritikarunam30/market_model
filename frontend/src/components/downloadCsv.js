// Saves rows as a CSV file. Values must be plain numbers, dates or words: commas and
// quotes are not escaped.
export const downloadCsv = (fileName, header, rows) => {
  const text = [header, ...rows].map((row) => row.join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};
