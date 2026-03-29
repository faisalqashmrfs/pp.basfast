// app/register/components/ProgressBar.tsx
'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import useRegisterStore from '../../store/register-store';

const steps = [
  { number: 1, title: 'التسجيل', path: '/register' },
  { number: 2, title: 'بيانات الهوية', path: '/register/step2' },
  { number: 3, title: 'نوع الحساب', path: '/register/step3' },
  { number: 4, title: 'إكمال البيانات', path: '/register/step4' },
  { number: 5, title: 'تم التسجيل', path: '/register/success' },
];

export default function ProgressBar() {
  const pathname = usePathname();
  const { completedSteps } = useRegisterStore();
  
  const getStepStatus = (stepNumber: number) => {
    const stepPath = steps.find(s => s.number === stepNumber)?.path;
    
    if (completedSteps.includes(stepNumber)) {
      return 'completed';
    }
    
    if (pathname === stepPath) {
      return 'active';
    }
    
    return 'pending';
  };

  return (
    <div className="progress-bar-container">
      <div className="progress-bar">
        <div 
          className="progress-bar-fill"
          style={{ 
            width: `${((completedSteps.length - 1) / (steps.length - 1)) * 100}%` 
          }}
        ></div>
      </div>
      
      <div className="progress-steps">
        {steps.map((step) => {
          const status = getStepStatus(step.number);
          
          return (
            <div key={step.number} className={`progress-step ${status}`}>
              <div className={`step-circle ${status}`}>
                {status === 'completed' ? (
                  <span className="step-check">✓</span>
                ) : (
                  <span className="step-number">{step.number}</span>
                )}
              </div>
              <span className="step-title">{step.title}</span>
              <div className="step-connector"></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}