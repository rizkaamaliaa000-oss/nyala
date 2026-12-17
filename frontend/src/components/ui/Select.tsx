import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  name?: string;
  required?: boolean;
  defaultValue?: string;
  variant?: 'default' | 'small';
}

export function Select({
  options,
  value: controlledValue,
  onChange,
  placeholder = 'Select option',
  className,
  name,
  required,
  defaultValue,
  variant = 'default'
}: SelectProps) {
  const [internalValue, setInternalValue] = React.useState<string>(defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : '');
  const value = controlledValue !== undefined && controlledValue !== null ? String(controlledValue) : internalValue;
  const selectId = React.useId();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const handleCloseDropdowns = (e: Event) => {
      const customEvent = e as CustomEvent<{ openerId: string }>;
      if (customEvent.detail?.openerId !== selectId) {
        setOpen(false);
      }
    };

    window.addEventListener('close-all-dropdowns', handleCloseDropdowns);
    return () => {
      window.removeEventListener('close-all-dropdowns', handleCloseDropdowns);
    };
  }, [selectId]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen) {
      const event = new CustomEvent('close-all-dropdowns', {
        detail: { openerId: selectId }
      });
      window.dispatchEvent(event);
    }
  };

  const handleValueChange = (newValue: string) => {
    if (onChange) {
      onChange(newValue);
    } else {
      setInternalValue(newValue);
    }
  };

  return (
    <SelectPrimitive.Root 
      value={value} 
      onValueChange={handleValueChange}
      required={required}
      open={open}
      onOpenChange={handleOpenChange}
    >
      <SelectPrimitive.Trigger
        className={cn(
          "flex w-full items-center justify-between rounded-xl border px-4 py-2 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500",
          variant === 'default' ? "h-11" : "h-8 px-2 text-[11px] rounded-lg",
          !value 
            ? "border-neutral-200 bg-neutral-50 text-neutral-400 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-500 dark:hover:bg-neutral-800"
            : variant === 'small'
              ? "bg-indigo-100 border-indigo-400 text-indigo-900 font-extrabold hover:bg-indigo-200 dark:bg-indigo-900 dark:border-indigo-600 dark:text-indigo-100 dark:hover:bg-indigo-800 shadow-sm"
              : "border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700",
          className
        )}
      >
        <span className="truncate text-left flex-1 min-w-0 mr-1">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon className="flex-shrink-0">
          <ChevronDown className={cn("h-4 w-4 opacity-50", variant === 'small' && value && "text-indigo-800 dark:text-indigo-200 opacity-90")} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      {name && (
        <input 
          type="hidden" 
          name={name} 
          value={value} 
          required={required} 
        />
      )}

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          className="solid-dropdown z-[100000] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-2xl border border-neutral-150/80 bg-white shadow-[0_12px_38px_-4px_rgba(0,0,0,0.12),0_8px_16px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_38px_-4px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.3)] animate-in fade-in-50 slide-in-from-top-2 duration-200 dark:border-neutral-800 dark:bg-neutral-950"
          position="popper"
          sideOffset={8}
        >
          <SelectPrimitive.Viewport className="p-1.5 max-h-[300px] overflow-y-auto custom-scrollbar">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="relative flex w-full cursor-pointer select-none items-center rounded-xl py-2.5 pl-9 pr-4 text-xs font-semibold outline-none transition-colors duration-150 text-neutral-700 dark:text-neutral-300 focus:bg-indigo-500 focus:text-white data-[disabled]:pointer-events-none data-[disabled]:opacity-50 dark:focus:bg-indigo-600 dark:focus:text-white"
              >
                <span className="absolute left-3 flex h-3.5 w-3.5 items-center justify-center">
                  <SelectPrimitive.ItemIndicator>
                    <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 group-focus:text-white focus:text-white" style={{ color: 'inherit' }} />
                  </SelectPrimitive.ItemIndicator>
                </span>
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
