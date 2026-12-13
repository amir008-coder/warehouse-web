import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AddUserForm from "@/components/AddUserForm";
import DeleteUserButton from "@/components/DeleteUserButton";

export default async function UsersPage() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") {
    redirect("/dashboard");
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
  });

  const currentUserId = (session.user as any).id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">مدیریت کاربران</h1>
        <p className="text-[#7f8c8d] mt-1">
          حداکثر ۵ کاربر پشتیبانی می‌شود ({users.length}/5)
        </p>
      </div>

      {users.length < 5 && (
        <div className="neu p-6">
          <h2 className="font-bold mb-4">افزودن کاربر جدید</h2>
          <AddUserForm />
        </div>
      )}

      <div className="neu overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#d8dee9]">
            <tr>
              <th className="py-3 px-4 text-right font-medium">نام</th>
              <th className="py-3 px-4 text-right font-medium">نام کاربری</th>
              <th className="py-3 px-4 text-right font-medium">نقش</th>
              <th className="py-3 px-4 text-right font-medium">تاریخ ایجاد</th>
              <th className="py-3 px-4 text-right font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-[#e0e5ec]">
                <td className="py-3 px-4 font-medium">{user.name}</td>
                <td className="py-3 px-4 font-mono" dir="ltr">
                  {user.username}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs ${
                      user.role === "ADMIN"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {user.role === "ADMIN" ? "مدیر" : "کاربر"}
                  </span>
                </td>
                <td className="py-3 px-4 text-[#7f8c8d]">
                  {new Date(user.createdAt).toLocaleDateString("fa-IR")}
                </td>
                <td className="py-3 px-4">
                  {user.id !== currentUserId ? (
                    <DeleteUserButton userId={user.id} username={user.username} />
                  ) : (
                    <span className="text-xs text-[#7f8c8d]">شما</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
