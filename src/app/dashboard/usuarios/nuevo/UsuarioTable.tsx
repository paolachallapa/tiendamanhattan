export default function UsuarioTable({ usuarios, currentUserId, onEdit, onDelete }: any) {
  return (
    <div className="bg-white rounded-3xl shadow-xl shadow-indigo-100 border border-white overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Nombre</th>
            <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Rol</th>
            <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {usuarios.map((u: any) => (
            <tr key={u.id} className="hover:bg-indigo-50/50 transition">
              <td className="px-8 py-5 font-bold text-gray-800">{u.nombre}</td>
              <td className="px-8 py-5"><span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-indigo-100 text-indigo-700 tracking-wider">{u.rol}</span></td>
              <td className="px-8 py-5 flex gap-4">
                <button onClick={() => onEdit(u)} className="text-indigo-600 hover:text-indigo-800 text-sm font-black">Editar</button>
                <button disabled={u.id === currentUserId} onClick={() => onDelete(u.id)} className="text-rose-500 hover:text-rose-700 text-sm font-black disabled:opacity-30 disabled:cursor-not-allowed">Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}