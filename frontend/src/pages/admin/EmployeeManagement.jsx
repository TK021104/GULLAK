
import { useEffect, useState } from "react";
import {
  Card,
  Table,
  Button,
  Input,
  Modal,
  Form,
  Tag,
  Space,
  Typography,
  Popconfirm,
  message,
  Row,
  Col,
  Statistic,
} from "antd";

import {
  PlusOutlined,
  EditOutlined,
  StopOutlined,
  CheckCircleOutlined,
  ArrowLeftOutlined,
  TeamOutlined,
  DeleteOutlined,
} from "@ant-design/icons";

import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const { Title, Text } = Typography;
const { Search } = Input;

function EmployeeManagement() {
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [searchText, setSearchText] = useState("");

  const [form] = Form.useForm();

  // Fetch employees from backend
  const fetchEmployees = async () => {
    try {
      setLoading(true);

      const response = await api.get("/management/employees");

      setEmployees(response.data.employees || []);
    } catch (error) {
      message.error(
        error.response?.data?.message || "Unable to fetch employees"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Open modal for adding employee
  const handleAdd = () => {
    setEditingEmployee(null);
    form.resetFields();
    setModalOpen(true);
  };

  // Open modal for editing employee
  const handleEdit = (employee) => {
    setEditingEmployee(employee);

    form.resetFields();

    form.setFieldsValue({
      name: employee.name,
      email: employee.email,
    });

    setModalOpen(true);
  };

  // Create or update employee
  const handleSubmit = async (values) => {
    try {
      if (editingEmployee) {
        await api.put(
          `/management/employees/${editingEmployee._id}`,
          {
            name: values.name,
            email: values.email,
          }
        );

        message.success("Employee updated successfully.");
      } else {
        await api.post("/management/employees", {
          name: values.name,
          email: values.email,
          password: values.password,
        });

        message.success(
          "Employee created successfully. Login credentials will be sent by email."
        );
      }

      setModalOpen(false);
      form.resetFields();
      setEditingEmployee(null);

      await fetchEmployees();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Unable to save employee"
      );
    }
  };

  // Activate or deactivate employee
  const handleStatusChange = async (employee) => {
    try {
      await api.put(
        `/management/employees/${employee._id}`,
        {
          isActive: !employee.isActive,
        }
      );

      message.success(
        employee.isActive
          ? "Employee deactivated successfully."
          : "Employee activated successfully."
      );

      await fetchEmployees();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Unable to update status"
      );
    }
  };

  // Permanently delete employee
  const handleDelete = async (employee) => {
    try {
      await api.delete(`/management/employees/${employee._id}`);

      message.success("Employee permanently deleted.");

      await fetchEmployees();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Unable to delete employee"
      );
    }
  };

  // Search employees
  const filteredEmployees = employees.filter((employee) => {
    const search = searchText.toLowerCase();

    return (
      employee.name?.toLowerCase().includes(search) ||
      employee.email?.toLowerCase().includes(search)
    );
  });

  const activeCount = employees.filter(
    (employee) => employee.isActive
  ).length;

  const inactiveCount = employees.length - activeCount;

  // Employee table columns
  const columns = [
    {
      title: "Sr. No.",
      key: "serial",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Employee Name",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "Email Address",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: () => <Tag color="blue">EMPLOYEE</Tag>,
    },
    {
      title: "Status",
      dataIndex: "isActive",
      key: "status",
      render: (isActive) =>
        isActive ? (
          <Tag color="success">Active</Tag>
        ) : (
          <Tag color="error">Inactive</Tag>
        ),
    },
    {
      title: "Joined On",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) =>
        date ? new Date(date).toLocaleDateString("en-IN") : "-",
    },
    {
      title: "Actions",
      key: "actions",
      width: 320,
      render: (_, employee) => (
        <Space size={6} wrap={false}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(employee)}
          >
            Edit
          </Button>

          <Popconfirm
            title={
              employee.isActive
                ? "Deactivate this employee?"
                : "Activate this employee?"
            }
            description="You can change this status again later."
            onConfirm={() => handleStatusChange(employee)}
            okText="Yes"
            cancelText="No"
          >
            <Button
              size="small"
              danger={employee.isActive}
              type={employee.isActive ? "default" : "primary"}
              icon={
                employee.isActive ? (
                  <StopOutlined />
                ) : (
                  <CheckCircleOutlined />
                )
              }
            >
              {employee.isActive ? "Deactivate" : "Activate"}
            </Button>
          </Popconfirm>

          <Popconfirm
            title="Permanently delete this employee?"
            description="This cannot be undone. Previous transaction history will be preserved."
            onConfirm={() => handleDelete(employee)}
            okText="Delete permanently"
            cancelText="Cancel"
            okButtonProps={{ danger: true }}
          >
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f4f6fa",
        padding: 30,
      }}
    >
      {/* Page Header */}
      <Row
        justify="space-between"
        align="middle"
        style={{ marginBottom: 25 }}
      >
        <div>
          <Title level={2} style={{ margin: 0 }}>
            Employee Management
          </Title>

          <Text type="secondary">
            Add, view, update and manage bank employees.
          </Text>
        </div>

        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate("/admin")}
          >
            Dashboard
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            Add Employee
          </Button>
        </Space>
      </Row>

      {/* Employee Statistics */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Total Employees"
              value={employees.length}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Active Employees"
              value={activeCount}
              valueStyle={{ color: "#16a34a" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Inactive Employees"
              value={inactiveCount}
              valueStyle={{ color: "#dc2626" }}
            />
          </Card>
        </Col>
      </Row>

      {/* Employee Table */}
      <Card
        title="All Employees"
        extra={
          <Search
            placeholder="Search by name or email"
            allowClear
            onChange={(event) => setSearchText(event.target.value)}
            style={{ width: 260 }}
          />
        }
      >
        <Table
          columns={columns}
          dataSource={filteredEmployees}
          rowKey="_id"
          loading={loading}
          pagination={{ pageSize: 8, showSizeChanger: true }}
          scroll={{ x: 1150 }}
          locale={{
            emptyText: "No employees found",
          }}
        />
      </Card>

      {/* Add / Edit Employee Modal */}
      <Modal
        title={
          editingEmployee ? "Edit Employee" : "Add New Employee"
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
          setEditingEmployee(null);
        }}
        onOk={() => form.submit()}
        okText={editingEmployee ? "Update Employee" : "Create Employee"}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label="Employee Name"
            name="name"
            rules={[
              {
                required: true,
                message: "Please enter employee name",
              },
              {
                min: 2,
                message: "Name must have at least 2 characters",
              },
            ]}
          >
            <Input placeholder="Enter full name" />
          </Form.Item>

          <Form.Item
            label="Email Address"
            name="email"
            rules={[
              {
                required: true,
                message: "Please enter email address",
              },
              {
                type: "email",
                message: "Enter a valid email address",
              },
            ]}
          >
            <Input placeholder="employee@example.com" />
          </Form.Item>

          {!editingEmployee && (
            <Form.Item
              label="Password"
              name="password"
              rules={[
                {
                  required: true,
                  message: "Please enter employee password",
                },
                {
                  min: 8,
                  message: "Password must contain at least 8 characters",
                },
              ]}
            >
              <Input.Password placeholder="Enter employee password" />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}

export default EmployeeManagement;
