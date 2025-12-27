
import React from 'react';
import { Character } from '../types';

interface CharacterCardProps {
  character: Character;
  onSelect: (character: Character) => void;
}

const CharacterCard: React.FC<CharacterCardProps> = ({ character, onSelect }) => {
  return (
    <button
      onClick={() => onSelect(character)}
      className="group relative flex flex-col items-center bg-slate-800/40 border border-slate-700 rounded-2xl p-6 transition-all duration-300 hover:bg-slate-800/60 hover:scale-[1.02] hover:shadow-xl hover:border-slate-500 text-left overflow-hidden"
    >
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${character.color} opacity-10 blur-2xl group-hover:opacity-20 transition-opacity`} />
      
      <div className="relative w-24 h-24 mb-4 rounded-2xl overflow-hidden shadow-lg">
        <img 
          src={character.avatarUrl} 
          alt={character.name}
          className="w-full h-full object-cover"
        />
        <div className={`absolute inset-0 bg-gradient-to-t from-black/40 to-transparent`} />
      </div>

      <div className="text-center z-10">
        <h3 className="text-xl font-bold text-white mb-1">{character.name}</h3>
        <p className="text-sm text-slate-400 font-medium mb-3">{character.role}</p>
        <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
          {character.personality}
        </p>
      </div>

      <div className="mt-6 w-full h-10 flex items-center justify-center rounded-xl bg-slate-700/50 group-hover:bg-white group-hover:text-slate-900 transition-colors duration-300">
        <span className="text-sm font-semibold">Start Call</span>
      </div>
    </button>
  );
};

export default CharacterCard;
