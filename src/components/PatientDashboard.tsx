import React, { useState, useEffect, useRef } from 'react';
import { usePatientStore, useAppStore } from '../stores';
import { SearchIcon, UsersIcon, ChevronRightIcon, UserPlusIcon, UploadIcon, ExportIcon } from './icons';

const PatientDashboard: React.FC = () => {
  const { patients, loadPatients, selectPatient, loadSampleData, exportAllData, importAllData } = usePatientStore();
  const { openPatientFormModal } = useAppStore();
  const [filteredPatients, setFilteredPatients] = useState(patients);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const initLoad = async () => {
      setIsLoading(true);
      await loadPatients();
      setIsLoading(false);
    };
    initLoad();
  }, [loadPatients]);

  useEffect(() => {
    setFilteredPatients(patients);
    const lowercasedQuery = searchQuery.toLowerCase();
    const filtered = patients.filter(p =>
        p.name.toLowerCase().includes(lowercasedQuery) ||
        (p.chartNumber && p.chartNumber.toLowerCase().includes(lowercasedQuery))
    );
    setFilteredPatients(filtered);
  }, [searchQuery, patients]);
  
  const handleRegisterNewPatient = (name: string) => {
    openPatientFormModal(name);
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      importAllData(file);
      event.target.value = '';
    }
  };

  const handleExportAll = () => {
    if (window.confirm("모든 환자와 진료 기록을 하나의 파일로 내보냅니다. 계속하시겠습니까?")) {
      exportAllData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">환자 대시보드</h1>
          <p className="text-muted-foreground mt-1">환자를 검색하거나 새로 등록하세요.</p>
        </div>
        <div className="flex items-center gap-2">
            <button
              onClick={handleImportClick}
              className="flex items-center gap-2 px-3 py-2 text-sm font-semibold bg-background text-foreground rounded-md border border-border hover:bg-accent transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
            >
              <UploadIcon className="w-4 h-4" />
              가져오기
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" />
            <button
              onClick={handleExportAll}
              disabled={patients.length === 0}
              className="flex items-center gap-2 px-3 py-2 text-sm font-semibold bg-background text-foreground rounded-md border border-border hover:bg-accent transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring disabled:opacity-50"
            >
              <ExportIcon className="w-4 h-4" />
              모두 내보내기
            </button>
          </div>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <SearchIcon className="w-5 h-5 text-muted-foreground" />
        </div>
        <input
          type="text"
          placeholder="환자 이름 또는 차트번호로 검색..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label="환자 이름 또는 차트번호로 검색"
        />
      </div>

       {!isLoading && patients.length === 0 && (
            <div className="p-4 bg-accent/50 rounded-lg border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                    <h3 className="font-semibold text-foreground">AHA EMR Assistant를 처음 사용하시나요?</h3>
                    <p className="text-sm text-muted-foreground">샘플 데이터를 불러와서 AI 어시스턴트의 모든 기능을 체험해보세요.</p>
                </div>
                <button
                    onClick={loadSampleData}
                    className="w-full sm:w-auto flex-shrink-0 px-4 py-2 bg-secondary text-secondary-foreground font-bold rounded-lg hover:bg-secondary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                >
                    샘플 데이터로 체험하기
                </button>
            </div>
       )}

      <div className="min-h-[300px]">
        {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">로딩 중...</div>
        ) : filteredPatients.length > 0 ? (
          <ul className="space-y-3">
            {filteredPatients.map((patient) => (
              <li key={patient.id}>
                <button
                  onClick={() => selectPatient(patient)}
                  className="w-full flex items-center justify-between p-4 rounded-lg bg-surface border border-border hover:bg-accent hover:shadow-md transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                >
                  <div className="flex items-center gap-3">
                    <div>
                        <p className="font-semibold text-foreground text-left">{patient.name}</p>
                        <p className="text-sm text-muted-foreground text-left">
                          생년월일: {patient.dob}
                        </p>
                    </div>
                    {patient.chartNumber && (
                        <span className="text-xs font-mono bg-accent text-accent-foreground px-2 py-0.5 rounded-full">{patient.chartNumber}</span>
                    )}
                  </div>
                  <ChevronRightIcon className="w-6 h-6 text-muted group-hover:text-foreground transition-colors" />
                </button>
              </li>
            ))}
          </ul>
        ) : searchQuery ? (
            <div className="text-center py-12">
              <UsersIcon className="w-16 h-16 mx-auto text-border" />
              <h3 className="mt-4 text-lg font-semibold text-foreground">
                '{searchQuery}'에 대한 검색 결과가 없습니다.
              </h3>
              <p className="mt-1 text-muted-foreground">
                새로 등록하시려면 아래 버튼을 눌러주세요.
              </p>
              <div className="mt-6">
                <button
                  onClick={() => handleRegisterNewPatient(searchQuery)}
                  className="inline-flex items-center px-6 py-3 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                >
                  <UserPlusIcon className="w-5 h-5 mr-2 -ml-1" />
                  '{searchQuery}'(으)로 새 환자 등록하기
                </button>
              </div>
            </div>
        ) : (
          <div className="text-center py-12">
            <UsersIcon className="w-16 h-16 mx-auto text-border" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">
              등록된 환자가 없습니다.
            </h3>
            <p className="mt-1 text-muted-foreground">
              상단의 '새 환자 등록' 버튼을 눌러 첫 환자를 추가하세요.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;