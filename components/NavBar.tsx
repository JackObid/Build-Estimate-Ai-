import * as React from 'react';
import { Home, Camera, Box, User, Star } from 'lucide-react';
import { ViewState } from '../types';

interface NavBarProps {
  currentView: ViewState;
  setView: (view: ViewState) => void;
}

export const NavBar: React.FC<NavBarProps> = ({ currentView, setView }) => {
  const NavItem = ({ view, icon: Icon, label }: { view: ViewState, icon: any, label: string }) => (
    <button
      onClick={() => setView(view)}
      className={`flex flex-col items-center justify-center w-full py-3 transition-colors ${
        currentView === view ? 'text-primary-600' : 'text-gray-400'
      }`}
    >
      <Icon size={24} className={currentView === view ? "fill-current" : ""} />
      <span className="text-[10px] mt-1 font-medium">{label}</span>
    </button>
  );

  return (
    <div className="w-full bg-white border-t border-gray-200 flex justify-around pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50 shrink-0">
      <NavItem view={ViewState.DASHBOARD} icon={Home} label="Home" />
      <NavItem view={ViewState.CAMERA} icon={Camera} label="Scan" />
      <NavItem view={ViewState.PROFILE} icon={User} label="Profile" />
    </div>
  );
};