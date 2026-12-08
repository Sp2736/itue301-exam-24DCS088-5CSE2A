/**
 * DataTable — Responsive horizontal-scroll wrapper for admin data tables
 * Owner: A03 | Used by: Admin pages
 */
export default function DataTable({ columns, rows, keyField = '_id', empty = 'No records found.' }) {
  if (!rows.length) return <p className="appt__meta">{empty}</p>;
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[keyField]}>
              {columns.map((c) => <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
