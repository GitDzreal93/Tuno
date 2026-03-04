'use client';

import { InputHTMLAttributes, forwardRef } from 'react';

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  showValue?: boolean;
  suffix?: string;
}

const Slider = forwardRef<HTMLInputElement, SliderProps>(
  ({ label, showValue = true, suffix = '', className = '', value, ...props }, ref) => {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        {(label || showValue) && (
          <div className="flex items-center justify-between text-sm">
            {label && <span className="text-gray-600 dark:text-gray-400">{label}</span>}
            {showValue && (
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {value}{suffix}
              </span>
            )}
          </div>
        )}
        <input
          ref={ref}
          type="range"
          value={value}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 dark:bg-gray-700"
          {...props}
        />
      </div>
    );
  }
);

Slider.displayName = 'Slider';

export default Slider;
