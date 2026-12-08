import React from 'react';
import { PatientRecord } from '../../data/patientsDatabase';
import { PatientSuperApp } from './superapp/PatientSuperApp';

interface PatientPortalProps {
  patient: PatientRecord;
  onUpdatePatient: (updated: PatientRecord) => void;
  onOpenApiKeyModal: () => void;
}

export const PatientPortal: React.FC<PatientPortalProps> = ({ patient }) => {
  return <PatientSuperApp initialMrin={patient?.mrin} />;
};
