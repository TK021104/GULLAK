
import { useEffect, useState } from "react";
import {
  Card,
  Col,
  Row,
  Typography,
  Table,
  Tag,
  Button,
  Spin,
  message,
  Statistic,
} from "antd";

import {
  TeamOutlined,
  UserOutlined,
  BankOutlined,
  LogoutOutlined,
} from "@ant-design/icons";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const { Title, Text } = Typography;

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function AdminDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [employees, setEmployees] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [branding, setBranding] = useState({ bankName: "GULLAK", tagline: "Banking Made Simple", logo: "" });

  // Fetch dashboard data automatically when page opens
  const fetchDashboardData = async () => {
    setLoading(true);

    try {
      const [employeeRes, customerRes, transactionRes, brandingRes] =
        await Promise.all([
          api.get("/management/employees"),
          api.get("/management/customers"),
          api.get("/transactions"),
          api.get("/management/branding"),
        ]);

      setEmployees(employeeRes.data.employees || []);
      setCustomers(customerRes.data.customers || []);
      setTransactions(transactionRes.data.transactions || []);
      setBranding(brandingRes.data.branding || { bankName: "GULLAK", tagline: "Banking Made Simple", logo: "" });
    } catch (error) {
      console.error("Dashboard error:", error);

      message.error(
        error.response?.data?.message ||
        "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedUser = JSON.parse(
      localStorage.getItem("user") || "null"
    );

    setUser(savedUser);
    fetchDashboardData();
  }, []);

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Calculate deposits
  const totalDeposits = transactions
    .filter(
      (t) =>
        t.type === "Credit" &&
        t.status === "Success"
    )
    .reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );

  // Calculate withdrawals
  const totalWithdrawals = transactions
    .filter(
      (t) =>
        t.type === "Debit" &&
        t.status === "Success"
    )
    .reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );

  // Generate monthly chart data
  const currentYear = new Date().getFullYear();

  const chartData = Array.from(
    { length: 12 },
    (_, index) => {
      const monthlyTransactions = transactions.filter((t) => {
        const date = new Date(t.createdAt);

        return (
          date.getFullYear() === currentYear &&
          date.getMonth() === index &&
          t.status === "Success"
        );
      });

      return {
        month: new Date(
          currentYear,
          index
        ).toLocaleString("en-IN", {
          month: "short",
        }),

        credit: monthlyTransactions
          .filter((t) => t.type === "Credit")
          .reduce(
            (sum, t) => sum + Number(t.amount || 0),
            0
          ),

        debit: monthlyTransactions
          .filter((t) => t.type === "Debit")
          .reduce(
            (sum, t) => sum + Number(t.amount || 0),
            0
          ),
      };
    }
  );

  // Latest 10 transactions
  const recentTransactions = [...transactions]
    .sort(
      (a, b) =>
        new Date(b.createdAt) -
        new Date(a.createdAt)
    )
    .slice(0, 10);

  // Transaction table columns
  const transactionColumns = [
    {
      title: "Reference",
      dataIndex: "referenceNumber",
      key: "referenceNumber",
    },
    {
      title: "Customer",
      key: "customer",
      render: (_, record) =>
        record.customer?.user?.name ||
        record.customerSnapshot?.name ||
        "Deleted Customer",
    },
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (type) => (
        <Tag color={type === "Credit" ? "green" : "red"}>
          {type}
        </Tag>
      ),
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      render: (amount) => formatCurrency(amount),
    },
    {
      title: "Date",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) =>
        date
          ? new Date(date).toLocaleDateString("en-IN")
          : "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "Success" ? "green" : "red"}>
          {status}
        </Tag>
      ),
    },
  ];

  // Loading screen
  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Spin size="large" tip="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div
      style={{
        padding: "30px",
        background: "#f4f6fa",
        minHeight: "100vh",
      }}
    >
      {/* Dashboard Header */}
      <Row
        justify="space-between"
        align="middle"
        style={{ marginBottom: 30 }}
        gutter={[12, 12]}
      >
        <Col>
          <Title level={2} style={{ margin: 0 }}>
            Admin Dashboard
          </Title>

          <Text type="secondary">
            Welcome back, {user?.name || "Administrator"}
          </Text>
        </Col>

        <Col>
          <Row gutter={[8, 8]}>
            <Col>
              <Button
                type="primary"
                icon={<UserOutlined />}
                onClick={() => navigate("/admin/employees")}
              >
                Manage Employees
              </Button>
            </Col>

            <Col>
              <Button
                type="primary"
                icon={<TeamOutlined />}
                onClick={() => navigate("/admin/customers")}
              >
                Manage Customers
              </Button>
            </Col>

            <Col>
              <Button
                type="primary"
                icon={<BankOutlined />}
                onClick={() => navigate("/admin/branding")}
              >
                Bank Branding
              </Button>
            </Col>

            <Col>
              <Button
                danger
                icon={<LogoutOutlined />}
                onClick={logout}
              >
                Logout
              </Button>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Dashboard Statistics */}
      <Row gutter={[20, 20]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Employees"
              value={employees.length}
              prefix={<TeamOutlined />}
              valueStyle={{ color: "#1677ff" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Customers"
              value={customers.length}
              prefix={<UserOutlined />}
              valueStyle={{ color: "#722ed1" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Deposits"
              value={totalDeposits}
              precision={2}
              prefix="₹"
              valueStyle={{ color: "#16a34a" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Withdrawals"
              value={totalWithdrawals}
              precision={2}
              prefix="₹"
              valueStyle={{ color: "#dc2626" }}
            />
          </Card>
        </Col>
      </Row>

      {/* Transaction Chart */}
      <Row
        gutter={[20, 20]}
        style={{ marginTop: 15 }}
      >
        <Col xs={24} lg={16}>
          <Card title={`Monthly Transactions (${currentYear})`}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />

                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                />

                <Legend />

                <Bar
                  dataKey="credit"
                  name="Deposits"
                  fill="#16a34a"
                />

                <Bar
                  dataKey="debit"
                  name="Withdrawals"
                  fill="#dc2626"
                />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Bank Information */}
        <Col xs={24} lg={8}>
          <Card title="Bank Information">
            {branding.logo && (
              <img src={branding.logo} alt="Bank logo" style={{ width: 72, height: 72, objectFit: "contain", marginBottom: 10 }} />
            )}
            <Title level={4}>{branding.bankName || "GULLAK"}</Title>
            <Text type="secondary">{branding.tagline || ""}</Text>

            <div style={{ marginTop: 25 }}>
              <Text strong>Logged in as:</Text>
              <p>{user?.email || "-"}</p>
              <Tag color="blue">ADMIN</Tag>
            </div>

            <div style={{ marginTop: 20 }}>
              <Text type="secondary">
                Total Transactions
              </Text>

              <Title level={3}>
                {transactions.length}
              </Title>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Recent Transactions */}
      <Card
        title="Recent Transactions"
        style={{ marginTop: 25 }}
      >
        <Table
          columns={transactionColumns}
          dataSource={recentTransactions}
          rowKey="_id"
          pagination={{ pageSize: 5 }}
          scroll={{ x: 800 }}
          locale={{
            emptyText: "No transactions available yet",
          }}
        />
      </Card>
    </div>
  );
}

export default AdminDashboard;
