// src/components/TableUI.jsx
// Tableau de données interactif réutilisable suivant l'architecture du projet de référence, enrichi du design OCR A Extended et export CSV.

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Search, Download } from "lucide-react";

const compareValues = (left, right) => {
  if (left == null) return right == null ? 0 : -1;
  if (right == null) return 1;
  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }
  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: "base",
  });
};

export function TableUI({
  columns = [],
  data = [],
  actions = [],
  title,
  searchPlaceholder = "Rechercher dans les données...",
  dataPerPageDefault = 6,
  enableExport = true,
  exportFilename = "donnees_export",
}) {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortKey, setSortKey] = useState(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [dataPerPage, setDataPerPage] = useState(dataPerPageDefault);

  const filteredData = useMemo(() => {
    const safeData = Array.isArray(data) ? data : [];
    const query = search.trim().toLowerCase();
    if (!query) return safeData;

    return safeData.filter((item) =>
      Object.entries(item ?? {}).some(([key, value]) => {
        if (typeof value === "object" && value !== null) return false;
        return String(value ?? "").toLowerCase().includes(query);
      })
    );
  }, [data, search]);

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    return [...filteredData].sort((left, right) => {
      const comparison = compareValues(left?.[sortKey], right?.[sortKey]);
      return sortAsc ? comparison : -comparison;
    });
  }, [filteredData, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / dataPerPage));
  const paginatedData = sortedData.slice(
    (currentPage - 1) * dataPerPage,
    currentPage * dataPerPage
  );

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortAsc((asc) => !asc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setCurrentPage(1);
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const exportCSV = () => {
    if (!sortedData.length) return;
    const headers = columns.map((c) => `"${c.label}"`).join(",");
    const rows = sortedData.map((row) =>
      columns
        .map((col) => {
          const val = row[col.key];
          return `"${String(val ?? "").replace(/"/g, '""')}"`;
        })
        .join(",")
    );
    const csvContent = "\uFEFF" + [headers, ...rows].join("\r\n");
    const csvBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const encodedUri = URL.createObjectURL(csvBlob);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${exportFilename}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(encodedUri);
  };

  return (
    <div className="table-ui-card">
      <div className="table-toolbar">
        {title && <h3 className="table-title">{title}</h3>}
        <div className="table-search-box">
          <Search size={16} className="search-icon" />
          <input
            name="tableSearch"
            aria-label="Rechercher"
            placeholder={searchPlaceholder}
            value={search}
            onChange={handleSearch}
            className="table-search-input"
          />
        </div>
        {enableExport && (
          <button
            type="button"
            onClick={exportCSV}
            className="btn btn-sm btn-outline-secondary"
            title="Exporter en CSV"
          >
            <Download size={14} className="me-1" /> Exporter CSV
          </button>
        )}
      </div>

      <div className="table-responsive">
        <table className="app-table">
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={column.key ?? `col-${index}`} className={column.align || "text-start"}>
                  <button
                    type="button"
                    className="table-th-btn"
                    onClick={() => handleSort(column.key)}
                  >
                    <span>{column.label}</span>
                    {sortKey === column.key ? (
                      sortAsc ? (
                        <ArrowUp size={14} className="sort-icon active" />
                      ) : (
                        <ArrowDown size={14} className="sort-icon active" />
                      )
                    ) : (
                      <span className="sort-placeholder">↕</span>
                    )}
                  </button>
                </th>
              ))}
              {actions.length > 0 && <th className="actions-heading">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item, rowIndex) => (
                <tr key={item?.id ?? rowIndex} className="table-row">
                  {columns.map((column, colIndex) => (
                    <td key={column.key ?? `cell-${colIndex}`} className={column.align || "text-start"}>
                      {column.render
                        ? column.render(item?.[column.key], item)
                        : (item?.[column.key] ?? "—")}
                    </td>
                  ))}
                  {actions.length > 0 && (
                    <td className="actions-cell">
                      <div className="table-action-buttons">
                        {actions.map((act, actIdx) => {
                          if (act.condition && !act.condition(item)) return null;
                          return (
                            <button
                              key={act.key ?? actIdx}
                              type="button"
                              className={`btn-action btn-action-${act.variant || "neutral"}`}
                              title={act.title || "Action"}
                              onClick={() => act.onClick?.(item)}
                              disabled={act.disabled?.(item)}
                            >
                              {typeof act.icon === "function" ? act.icon(item) : act.icon}
                              {act.label && <span className="ms-1">{act.label}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={Math.max(columns.length + (actions.length ? 1 : 0), 1)}
                  className="table-empty-cell"
                >
                  Aucun enregistrement correspondant dans la base de données.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <div className="table-count text-muted">
          Affichage de {paginatedData.length} sur {sortedData.length} élément(s)
          {search && ` (filtré depuis ${data.length})`}
        </div>

        {totalPages > 1 && (
          <div className="table-pagination">
            <button
              type="button"
              className="btn-page"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Précédent
            </button>
            <span className="page-indicator">
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              className="btn-page"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default TableUI;
