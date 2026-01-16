import React, { useState, useEffect, useRef } from 'react';
import { usePatientStore } from '../stores';
import { Patient } from '../types';
import { SearchIcon, UserCircleIcon } from './icons';

const GlobalPatientSearch: React.FC = () => {
    const { patients, loadPatients, selectPatient } = usePatientStore();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Patient[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (patients.length === 0) {
            loadPatients();
        }
    }, [loadPatients, patients.length]);

    useEffect(() => {
        if (query.trim().length > 0) {
            const lowercasedQuery = query.toLowerCase();
            const filtered = patients.filter(p =>
                p.name.toLowerCase().includes(lowercasedQuery) ||
                (p.chartNumber && p.chartNumber.toLowerCase().includes(lowercasedQuery))
            );
            setResults(filtered);
            setIsOpen(true);
        } else {
            setResults([]);
            setIsOpen(false);
        }
    }, [query, patients]);
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleSelect = (patient: Patient) => {
        selectPatient(patient);
        setQuery('');
        setIsOpen(false);
    };

    return (
        <div className="relative w-full" ref={searchRef}>
            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <SearchIcon className="w-5 h-5 text-muted-foreground" />
                </div>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => { if(query.trim().length > 0) setIsOpen(true); }}
                    placeholder="환자 검색..."
                    className="w-full bg-background border border-input rounded-md pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    aria-label="빠른 환자 검색"
                />
            </div>
            
            {isOpen && (
                <div className="absolute top-full mt-2 w-full bg-surface rounded-lg shadow-2xl border border-border z-30 max-h-80 overflow-y-auto">
                    {results.length > 0 ? (
                        <ul>
                            {results.map((patient, index) => (
                                <li key={patient.id} className={index > 0 ? 'border-t border-border' : ''}>
                                    <button
                                        onClick={() => handleSelect(patient)}
                                        className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-accent transition-colors focus:outline-none focus:bg-accent"
                                    >
                                        <UserCircleIcon className="w-6 h-6 text-muted-foreground flex-shrink-0" />
                                        <div>
                                            <p className="font-semibold text-foreground text-sm">{patient.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {patient.dob} {patient.chartNumber && `(${patient.chartNumber})`}
                                            </p>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                            '{query}'에 대한 검색 결과가 없습니다.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default GlobalPatientSearch;
