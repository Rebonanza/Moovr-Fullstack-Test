import { useEffect } from 'react';
import { createProduct, fetchProduct, updateProduct } from '../api/products';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Plus, X } from 'lucide-react';

// Validation schemas
const AttrSchema = z.object({
  key: z.string().min(1, 'Key is required'),
  type: z.enum(['string', 'number', 'boolean', 'date']),
  value: z.any(),
});

const ProductSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(1, 'SKU is required'),
  description: z.string().optional().nullable(),
  status: z.enum(['draft', 'published']).default('draft'),
  attrs: z.array(AttrSchema).optional(),
});

type FormValues = z.infer<typeof ProductSchema>;

export default function ProductForm({ mode = 'create' }: { mode?: 'create' | 'edit' }) {
  const navigate = useNavigate();
  const params = useParams();

  const form = useForm<FormValues>({
    resolver: zodResolver(ProductSchema),
    defaultValues: {
      name: '',
      sku: '',
      description: '',
      status: 'draft',
      attrs: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'attrs',
  });

  // Load product data for edit mode
  useEffect(() => {
    if (mode === 'edit' && params.uuid) {
      fetchProduct(params.uuid)
        .then((p) => {
          const custom = p.custom_attributes || {};
          const list = Object.keys(custom).map((k) => ({
            key: k,
            type: (typeof custom[k] === 'number'
              ? 'number'
              : typeof custom[k] === 'boolean'
              ? 'boolean'
              : 'string') as 'string' | 'number' | 'boolean' | 'date',
            value: custom[k],
          }));
          form.reset({
            name: p.name || '',
            sku: p.sku || '',
            description: p.description || '',
            status: (p.status || 'draft') as 'draft' | 'published',
            attrs: list,
          });
        })
        .catch((err) => {
          toast.error('Failed to load product');
          console.error(err);
        });
    }
  }, [mode, params.uuid, form]);

  function addAttr() {
    append({ key: '', type: 'string', value: '' });
  }

  async function onSubmit(values: FormValues) {
    const custom: Record<string, any> = {};
    (values.attrs || []).forEach((a) => {
      let val: any = a.value;
      if (a.type === 'number') val = Number(val);
      if (a.type === 'boolean') val = val === true || val === 'true';
      if (a.type === 'date') val = val; // assume ISO string from input
      custom[a.key] = val;
    });

    const payload = {
      name: values.name,
      sku: values.sku,
      description: values.description,
      status: values.status,
      custom_attributes: custom,
    };

    try {
      if (mode === 'create') {
        await createProduct(payload);
        toast.success('Product created successfully!');
      } else if (mode === 'edit' && params.uuid) {
        await updateProduct(params.uuid, payload);
        toast.success('Product updated successfully!');
      }
      navigate('/products');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save product');
    }
  }

  return (
    <div className="py-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {mode === 'create' ? 'Create Product' : 'Edit Product'}
        </h1>
        <p className="text-muted-foreground mt-1">
          {mode === 'create'
            ? 'Add a new product to your catalog'
            : 'Update product information'}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Product Information Card */}
          <Card>
            <CardHeader>
              <CardTitle>Product Information</CardTitle>
              <CardDescription>
                Basic product details and description
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Name and SKU - Two Column Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter product name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sku"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SKU</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter SKU" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Description */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <textarea
                        placeholder="Enter product description (optional)"
                        className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormDescription>
                      Provide a detailed description of the product
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Status */}
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Set the product visibility status
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Custom Attributes Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Custom Attributes</CardTitle>
                  <CardDescription>
                    Add custom properties to your product
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addAttr}
                >
                  <Plus className="size-4 mr-2" />
                  Add Attribute
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {fields.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No custom attributes yet</p>
                  <p className="text-sm mt-1">
                    Click "Add Attribute" to create custom properties
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {fields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="grid grid-cols-12 gap-4 p-4 border rounded-lg bg-gray-50/50"
                    >
                      {/* Key */}
                      <div className="col-span-12 md:col-span-4">
                        <FormField
                          control={form.control}
                          name={`attrs.${idx}.key`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Key</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g., color, size"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Type */}
                      <div className="col-span-6 md:col-span-3">
                        <FormField
                          control={form.control}
                          name={`attrs.${idx}.type`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Type</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="string">String</SelectItem>
                                  <SelectItem value="number">Number</SelectItem>
                                  <SelectItem value="boolean">Boolean</SelectItem>
                                  <SelectItem value="date">Date</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Value */}
                      <div className="col-span-6 md:col-span-4">
                        <FormField
                          control={form.control}
                          name={`attrs.${idx}.value`}
                          render={({ field }) => {
                            const attrType = form.watch(`attrs.${idx}.type`);
                            if (attrType === 'date') {
                              return (
                                <FormItem>
                                  <FormLabel className="text-xs">Value</FormLabel>
                                  <FormControl>
                                    <Input type="date" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              );
                            }
                            if (attrType === 'boolean') {
                              return (
                                <FormItem>
                                  <FormLabel className="text-xs">Value</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value?.toString() || 'false'}>
                                    <FormControl>
                                      <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select value" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="true">True</SelectItem>
                                      <SelectItem value="false">False</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              );
                            }
                            if (attrType === 'number') {
                              return (
                                <FormItem>
                                  <FormLabel className="text-xs">Value</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      placeholder="0"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              );
                            }
                            return (
                              <FormItem>
                                <FormLabel className="text-xs">Value</FormLabel>
                                <FormControl>
                                  <Input placeholder="Enter value" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />
                      </div>

                      {/* Remove Button */}
                      <div className="col-span-12 md:col-span-1 flex items-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(idx)}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/products')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting
                ? 'Saving...'
                : mode === 'create'
                ? 'Create Product'
                : 'Update Product'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
