import type { SoapNote, PrescriptionDetails } from '../types';

const fieldTitles: Record<string, string> = {
    onset: "Onset",
    hpi: "HPI",
    pmHx: "PMHx",
    medsAllergies: "Med/Allergy",
    socialHistory: "SHx",
    ros: "ROS",
    physicalExam: "P/Ex",
    labResults: "Lab/Img",
    impression: "Imp",
    differentialDiagnosis: "DDx",
    suggestedKcdCodes: "KCD",
    treatment: "Tx. Plan",
    medication: "Rx. Plan",
    patientEducation: "Pt. Edu",
    followUp: "F/U"
};

const formatField = (label: string, value?: string): string => {
    if (!value || typeof value !== 'string' || !value.trim()) return '';
    return `${label}: ${value.trim()}\n`;
};

export const copySoapNoteToEmrFormat = (soapNote: SoapNote): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!soapNote) {
      return reject(new Error("No SOAP note to copy."));
    }

    const { chiefComplaint, subjective, objective, assessment, plan } = soapNote;
    let emrText = '';

    emrText += `C.C: ${chiefComplaint || ''}\n\n`;

    emrText += "S)\n";
    emrText += formatField(fieldTitles.onset, subjective?.onset);
    emrText += formatField(fieldTitles.hpi, subjective?.hpi);
    emrText += formatField(fieldTitles.pmHx, subjective?.pmHx);
    emrText += formatField(fieldTitles.medsAllergies, subjective?.medsAllergies);
    emrText += formatField(fieldTitles.socialHistory, subjective?.socialHistory);
    emrText += formatField(fieldTitles.ros, subjective?.ros);
    emrText += "\n";

    emrText += "O)\n";
    emrText += formatField(fieldTitles.physicalExam, objective?.physicalExam);
    emrText += formatField(fieldTitles.labResults, objective?.labResults);
    emrText += "\n";

    emrText += "A)\n";
    emrText += formatField(fieldTitles.impression, assessment?.impression);
    emrText += formatField(fieldTitles.differentialDiagnosis, assessment?.differentialDiagnosis);
    emrText += formatField(fieldTitles.suggestedKcdCodes, assessment?.suggestedKcdCodes);
    emrText += "\n";
    
    emrText += "P)\n";
    emrText += formatField(fieldTitles.treatment, plan?.treatment);
    emrText += formatField(fieldTitles.medication, plan?.medication);
    emrText += formatField(fieldTitles.patientEducation, plan?.patientEducation);
    emrText += formatField(fieldTitles.followUp, plan?.followUp);

    navigator.clipboard.writeText(emrText.trim())
      .then(resolve)
      .catch(reject);
  });
};

export const copyPrescriptionToEmrFormat = (
    details: PrescriptionDetails,
    note: string,
    date: number,
): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!details) {
      return reject(new Error("No prescription data to copy."));
    }
    
    const formattedDate = new Date(date).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\.\s/g, '.').replace(/\.$/, '');

    // The AI prompt is updated to not include tables in the note. This is safer.
    const noteLines = note.split('\n');
    const noteWithoutTable = noteLines.filter(line => !line.trim().startsWith('|') && !line.trim().startsWith(':--')).join('\n').trim();

    
    let emrText = `[진료일]: ${formattedDate}\n\n`;
    emrText += `[처방명]: ${details.name}\n\n`;
    emrText += `[처방 의도]:\n${details.intent}\n\n`;
    emrText += `[처방 구성]:\n`;
    details.composition.forEach(herb => {
        emrText += `- ${herb.name}: ${herb.dosage}\n`;
    });
    emrText += `\n[임상 노트]:\n${noteWithoutTable}`;

    navigator.clipboard.writeText(emrText.trim())
      .then(resolve)
      .catch(reject);
  });
};