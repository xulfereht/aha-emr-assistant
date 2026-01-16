import React from 'react';
import type { AppStep } from '../types';

interface StepperProps {
  currentStep: AppStep;
  completedSteps: { [key in AppStep]?: boolean };
  onStepClick: (step: AppStep) => void;
  steps: { id: AppStep; name: string; icon: React.FC<{className?: string}> }[];
}

export const Stepper: React.FC<StepperProps> = ({ currentStep, completedSteps, onStepClick, steps }) => {
    
  return (
    <nav aria-label="Progress">
      <ol role="list" className="flex items-start">
        {steps.map((step, stepIdx) => {
          const isCompleted = completedSteps[step.id] || false;
          const isCurrent = currentStep === step.id;
          const canClick = isCompleted && !isCurrent;

          return (
            <li key={step.name} className={`relative ${stepIdx !== steps.length - 1 ? 'pr-12 sm:pr-24' : ''}`}>
              {/* Connector line */}
              {stepIdx < steps.length - 1 ? (
                <div
                  className={`absolute left-1/2 top-4 -ml-px h-0.5 w-full transform -translate-x-1/2 ${
                    isCompleted || isCurrent ? 'bg-primary' : 'bg-border'
                  }`}
                  style={{ left: '50%', width: 'calc(100% + 3rem + 3rem)', zIndex: -1 }}
                  aria-hidden="true"
                />
              ) : null}
              
              <button
                onClick={() => onStepClick(step.id)}
                disabled={!canClick}
                className={`flex flex-col items-center w-20 text-center focus:outline-none ${canClick ? 'cursor-pointer' : 'cursor-default'}`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <div className={`relative flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                  isCompleted ? 'bg-primary' : isCurrent ? 'border-2 border-primary bg-surface' : 'border-2 border-border bg-surface'
                }`}>
                  <step.icon className={`h-5 w-5 ${isCompleted ? 'text-primary-foreground' : isCurrent ? 'text-primary' : 'text-muted-foreground'}`} />
                </div>
                <p className={`mt-2 text-xs font-semibold ${isCurrent ? 'text-primary' : 'text-foreground'}`}>
                  {step.name}
                </p>
              </button>
              <span className="sr-only">
                {isCompleted ? `${step.name} - 완료` : isCurrent ? `${step.name} - 현재 단계` : `${step.name} - 예정`}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};