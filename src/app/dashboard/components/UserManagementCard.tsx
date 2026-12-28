"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, MoreHorizontal } from "lucide-react";

interface TaskItem {
  id: string;
  title: string;
  href?: string;
}

const UserManagementCard: React.FC = () => {
  const tasks: TaskItem[] = [
    {
      id: "1",
      title: "General",
      href: "/dashboard/settings/general",
    },
    {
      id: "2",
      title: "Users and Roles",
      href: "/dashboard/settings/users-roles",
    },
  ];

  return (
    <div
      className="w-full bg-white rounded-2xl border border-[#EEF0F4] relative"
      style={{ height: "345px" }}
    >
      {/* Header Section */}
      <div className="flex items-center justify-between px-5 pt-[18px] pb-0">
        {/* Icon + Title */}
        <div className="flex items-center gap-5">
          {/* Icon Circle */}
          <div className="w-[38px] h-[38px] bg-[#EEF2FF] rounded-full flex items-center justify-center flex-shrink-0">
            <Image
              src="/userManagementIcon.svg"
              alt="User management"
              width={24}
              height={24}
            />
          </div>

          {/* Title */}
          <h3
            className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]"
            style={{ fontFamily: "DM Sans" }}
          >
            User Management
          </h3>
        </div>

        {/* More Button */}
        <button className="w-[37px] h-[37px] bg-[rgba(238,242,255,0.4)] rounded-[10px] flex items-center justify-center hover:bg-[rgba(238,242,255,0.6)] transition-colors">
          <MoreHorizontal className="w-6 h-6 text-[#4F46E5]" />
        </button>
      </div>

      {/* Tasks List */}
      <div className="flex flex-col gap-2 px-7 pt-7">
        {tasks.map((task) => {
          const content = (
            <div className="w-full h-7">
              <div className="flex items-center gap-5">
                {/* Arrow Icon */}
                <div className="w-5 h-5 flex items-center justify-center">
                  <ChevronRight className="w-5 h-5 text-[#64748B]" />
                </div>

                {/* Task Title */}
                <span
                  className="text-base font-medium text-[#64748B] tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  {task.title}
                </span>
              </div>
            </div>
          );

          return task.href ? (
            <Link
              key={task.id}
              href={task.href}
              className="group rounded-md hover:bg-[#F9FAFB] transition-colors"
            >
              <div className="flex items-center gap-5 py-1">
                <div className="w-5 h-5 flex items-center justify-center">
                  <ChevronRight className="w-5 h-5 text-[#64748B] group-hover:text-[#4F46E5] transition-colors" />
                </div>
                <span
                  className="text-base font-medium text-[#64748B] group-hover:text-[#4F46E5] tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  {task.title}
                </span>
              </div>
            </Link>
          ) : (
            <div key={task.id}>{content}</div>
          );
        })}
      </div>
    </div>
  );
};

export default UserManagementCard;
