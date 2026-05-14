import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorkspace } from '../context/WorkspaceContext';

const FilePanel = () => {
  const { files, uploadFile, deleteFile, downloadFile, uploadLoading } = useWorkspace();
  const [uploadStatus, setUploadStatus] = useState('idle'); // 'idle' | 'uploading' | 'finished'
  const fileInputRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadStatus('uploading');
      const success = await uploadFile(file);
      e.target.value = null; // reset
      if (success) {
        setUploadStatus('finished');
        setTimeout(() => setUploadStatus('idle'), 1000);
      } else {
        setUploadStatus('idle');
      }
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="flex flex-col gap-6">
      
      {/* Uploaded Files Section */}
      <div className="glass-panel p-6 flex flex-col h-full">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold">Uploaded Datasets</h3>
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadStatus === 'uploading' || uploadLoading}
            className="btn btn-primary text-xs px-3 py-1.5 rounded flex items-center justify-center gap-2 disabled:opacity-50 min-w-[110px] transition-all"
          >
            <AnimatePresence mode="wait">
              {uploadStatus === 'uploading' ? (
                <motion.div key="uploading" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration: 0.2}} className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : uploadStatus === 'finished' ? (
                <motion.span key="finished" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration: 0.2}} className="font-semibold tracking-wider">FINISHED</motion.span>
              ) : (
                <motion.div key="idle" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration: 0.2}} className="flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  Upload CSV
                </motion.div>
              )}
            </AnimatePresence>
          </button>
          <input 
            type="file" 
            accept=".csv" 
            ref={fileInputRef} 
            onChange={handleUpload} 
            className="hidden" 
          />
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {(!files?.uploaded || files.uploaded.length === 0) ? (
            <div className="text-sm text-[var(--text-muted)] italic py-4 text-center border-2 border-dashed border-[rgba(255,255,255,0.05)] rounded-lg">
              No files uploaded yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {files.uploaded.map((f, i) => (
                <li key={i} className="flex items-center justify-between p-3 bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-lg group hover:border-[rgba(99,102,241,0.3)] transition-colors">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="p-2 bg-[rgba(99,102,241,0.1)] rounded text-[var(--accent-1)] shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-medium truncate" title={f.name}>{f.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{formatSize(f.size_bytes)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => downloadFile(f.name)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-3)] hover:border-[var(--accent-3)] hover:shadow-[0_0_8px_var(--accent-3)] border border-transparent bg-[#1f2937] rounded transition-all" title="Download">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    </button>
                    <button onClick={() => deleteFile(f.name)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--danger)] hover:border-[var(--danger)] hover:shadow-[0_0_8px_var(--danger)] border border-transparent bg-[#1f2937] rounded transition-all" title="Delete">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Cleaned Datasets Section */}
      {(files?.cleaned && files.cleaned.length > 0) && (
        <div className="glass-panel p-6 flex flex-col h-1/2">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--success)] shadow-[0_0_8px_var(--success)]"></span>
            Cleaned Datasets
          </h3>
          <div className="flex-1 overflow-y-auto">
            <ul className="space-y-3">
              {files.cleaned.map((f, i) => (
                <li key={i} className="flex items-center justify-between p-3 bg-[rgba(16,185,129,0.05)] border border-[rgba(16,185,129,0.2)] rounded-lg group">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="p-2 bg-[rgba(16,185,129,0.1)] rounded text-[var(--success)] shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-medium truncate text-[var(--success)]" title={f.name}>{f.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{formatSize(f.size_bytes)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => downloadFile(f.name)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--success)] hover:border-[var(--success)] hover:shadow-[0_0_8px_var(--success)] border border-transparent bg-[#1f2937] rounded transition-all" title="Download">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    </button>
                    <button onClick={() => deleteFile(f.name, 'cleaned')} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--danger)] hover:border-[var(--danger)] hover:shadow-[0_0_8px_var(--danger)] border border-transparent bg-[#1f2937] rounded transition-all" title="Delete">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

    </div>
  );
};

export default FilePanel;
