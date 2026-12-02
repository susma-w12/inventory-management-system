"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";

export function ApplicationStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "SUBMITTED":
    case "UNDER_REVIEW":
      return <Badge variant="warning">{status.replace(/_/g, " ")}</Badge>;
    case "INFO_REQUESTED":
      return <Badge variant="info">INFO REQUESTED</Badge>;
    case "APPROVED":
    case "ACTIVATED":
      return <Badge variant="success">{status}</Badge>;
    case "REJECTED":
      return <Badge variant="danger">REJECTED</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function OrganizationStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="success">ACTIVE</Badge>;
    case "PENDING":
      return <Badge variant="warning">PENDING</Badge>;
    case "SUSPENDED":
      return <Badge variant="danger">SUSPENDED</Badge>;
    case "INACTIVE":
      return <Badge variant="neutral">INACTIVE</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function UserStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="success">ACTIVE</Badge>;
    case "PENDING_ACTIVATION":
      return <Badge variant="warning">PENDING</Badge>;
    case "DISABLED":
      return <Badge variant="danger">DISABLED</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function RoleBadge({ role }: { role: string }) {
  switch (role) {
    case "PLATFORM_ADMIN":
      return <Badge variant="purple">PLATFORM ADMIN</Badge>;
    case "COMPANY_ADMIN":
      return <Badge variant="info">COMPANY ADMIN</Badge>;
    case "COMPANY_EMPLOYEE":
      return <Badge variant="secondary">COMPANY EMPLOYEE</Badge>;
    case "DISTRIBUTOR_ADMIN":
      return <Badge variant="outline">DISTRIBUTOR ADMIN</Badge>;
    case "DISTRIBUTOR_EMPLOYEE":
      return <Badge variant="neutral">DISTRIBUTOR EMPLOYEE</Badge>;
    case "SALESMAN":
      return <Badge variant="warning">SALESMAN</Badge>;
    default:
      return <Badge variant="neutral">{role}</Badge>;
  }
}
