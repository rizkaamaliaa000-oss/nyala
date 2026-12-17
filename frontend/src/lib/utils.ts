import {clsx, type ClassValue} from "clsx";
import { twMerge } from "tailwind-merge";

export function formatDate(date: string | Date | null | undefined) {
    if(!date) return '-';
    const d = new Date(date);
    if(isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

export function cn(...inputs: ClassValue[]){
    return twMerge(clsx(inputs));
}