import { useState, useEffect } from 'react';
import { api } from '../utils/api';

const DataGrid = ({ datasetName }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/api/homepage/dataset/${datasetName}?page=${page}&page_size=20`);
        setData(response);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [datasetName, page]);

  if (error) return <div className="p-4 text-danger bg-danger/10 rounded-md border border-danger/20">{error}</div>;
  if (!data && loading) return <div className="h-[400px] flex items-center justify-center text-slate-500 animate-pulse">Loading data stream...</div>;
  if (!data) return null;

  const renderCell = (col, value) => {
    if (value === null || value === '') return '-';
    const strVal = String(value);
    
    // Aesthetic color coding based on context
    if (col.toLowerCase().includes('sentiment') || col.toLowerCase().includes('classification')) {
      if (strVal.toLowerCase().includes('greed')) return <span className="text-success font-medium">{strVal}</span>;
      if (strVal.toLowerCase().includes('fear')) return <span className="text-danger font-medium">{strVal}</span>;
    }
    
    if (col.toLowerCase() === 'pnl') {
      if (Number(value) > 0) return <span className="text-success font-mono">{strVal}</span>;
      if (Number(value) < 0) return <span className="text-danger font-mono">{strVal}</span>;
    }

    // Default formatting
    if (!isNaN(value) && value !== '') {
      return <span className="font-mono text-slate-300">{strVal}</span>;
    }
    
    return strVal;
  };

  return (
    <div className="flex flex-col h-[500px] bg-background-secondary/50 rounded-xl overflow-hidden border border-border-glass backdrop-blur-sm">
      <div className="flex-1 overflow-auto custom-scrollbar">
        <table className="w-full text-left border-collapse text-sm">
          <thead className="sticky top-0 bg-slate-900/90 backdrop-blur text-slate-400 shadow-sm z-10">
            <tr>
              {data.columns.map((col, i) => (
                <th key={i} className="p-3.5 font-semibold border-b border-white/5 whitespace-nowrap uppercase tracking-wider text-xs">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, i) => (
              <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                {data.columns.map((col, j) => (
                  <td key={j} className="p-3.5 whitespace-nowrap text-slate-200">
                    {renderCell(col, row[col])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="bg-slate-900/80 p-3 border-t border-white/5 flex items-center justify-between text-xs text-slate-400 font-mono">
        <div>
          {((page - 1) * 20) + 1} - {Math.min(page * 20, data.total)} / {data.total.toLocaleString()}
        </div>
        <div className="flex gap-1">
          <button 
            disabled={page === 1} 
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Prev
          </button>
          <button 
            disabled={page >= data.total_pages} 
            onClick={() => setPage(p => Math.min(data.total_pages, p + 1))}
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataGrid;
