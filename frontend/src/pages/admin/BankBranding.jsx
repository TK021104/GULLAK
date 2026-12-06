
import { useEffect, useState } from "react";
import {
  Card,
  Form,
  Input,
  Button,
  Typography,
  Spin,
  message,
  Image,
} from "antd";
import {
  ArrowLeftOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const { Title, Text } = Typography;

function BankBranding() {
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState("");

  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const response = await api.get("/management/branding");
        const branding = response.data.branding;

        form.setFieldsValue({
          bankName: branding.bankName,
          tagline: branding.tagline,
          logo: branding.logo,
        });

        setLogo(branding.logo || "");
      } catch (error) {
        message.error(
          error.response?.data?.message ||
          "Unable to load bank branding."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchBranding();
  }, [form]);

  const handleSave = async (values) => {
    setSaving(true);

    try {
      const response = await api.put(
        "/management/branding",
        values
      );

      form.setFieldsValue(response.data.branding);
      setLogo(response.data.branding.logo || "");

      message.success("Bank branding updated successfully.");
    } catch (error) {
      message.error(
        error.response?.data?.message ||
        "Unable to update bank branding."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      padding: 30,
      background: "#f4f6fa",
    }}>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate("/admin")}
        style={{ marginBottom: 20 }}
      >
        Back to Dashboard
      </Button>

      <Card style={{ maxWidth: 750, margin: "0 auto" }}>
        <Title level={2}>Bank Branding</Title>
        <Text type="secondary">
          Manage your bank's name, tagline and logo.
        </Text>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          style={{ marginTop: 30 }}
        >
          <Form.Item
            label="Bank Name"
            name="bankName"
            rules={[
              { required: true, message: "Enter bank name." },
            ]}
          >
            <Input placeholder="GULLAK" size="large" />
          </Form.Item>

          <Form.Item
            label="Bank Tagline"
            name="tagline"
          >
            <Input
              placeholder="Banking Made Simple"
              size="large"
            />
          </Form.Item>

          <Form.Item
            label="Bank Logo URL"
            name="logo"
          >
            <Input
              placeholder="Enter an image URL"
              size="large"
              onChange={(e) => setLogo(e.target.value)}
            />
          </Form.Item>

          {logo && (
            <div style={{ marginBottom: 25 }}>
              <Text strong>Logo Preview</Text>
              <div style={{ marginTop: 10 }}>
                <Image
                  src={logo}
                  alt="Bank logo preview"
                  width={150}
                  style={{ objectFit: "contain" }}
                />
              </div>
            </div>
          )}

          <Button
            type="primary"
            htmlType="submit"
            icon={<SaveOutlined />}
            loading={saving}
            size="large"
          >
            Save Changes
          </Button>
        </Form>
      </Card>
    </div>
  );
}

export default BankBranding;
