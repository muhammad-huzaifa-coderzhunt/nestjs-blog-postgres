import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Blog } from './entity/blog.entity';
import { CreateBlogDto, UpdateBlogDto } from './dto/create-blog.dto';
import { cloudinary } from '../config/cloudinary.config';

@Injectable()
export class BlogService {
  constructor(
    @InjectRepository(Blog)
    private blogRepository: Repository<Blog>,
  ) {}

  private uploadBufferToCloudinary(buffer: Buffer, publicIdBase: string) {
    return new Promise<any>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'blogs', public_id: publicIdBase, overwrite: true },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        },
      );
      stream.end(buffer);
    });
  }

  private async uploadImage(file?: Express.Multer.File) {
    if (!file) return null;
    if (file.buffer) {
      const base =
        (file.originalname?.split('.').slice(0, -1).join('.') || 'blog') +
        '_' +
        Date.now();
      const result = await this.uploadBufferToCloudinary(file.buffer, base);
      console.log('result', result);
      return result.secure_url || result.url;
    } else if ((file as any).path) {
      const result = await cloudinary.uploader.upload((file as any).path);
      return result.secure_url || result.url;
    }
    return null;
  }

  async create(createBlogDto: CreateBlogDto, file?: Express.Multer.File) {
    const blogData: Partial<Blog> = { ...createBlogDto };
    if (file) {
      const url = await this.uploadImage(file);
      if (url) blogData.image = url;
    }
    const blog = this.blogRepository.create(blogData as any);
    await this.blogRepository.save(blog);
    return { message: 'Blog created successfully', blog };
  }

  async update(
    id: string,
    updateBlogDto: UpdateBlogDto,
    file?: Express.Multer.File,
  ) {
    const convertedId = String(id);
    const existing = await this.blogRepository.findOne({
      where: { id: convertedId },
    });
    if (!existing) throw new NotFoundException('Blog not found');

    if (file) {
      const url = await this.uploadImage(file);
      if (url) existing.image = url;
    }

    this.blogRepository.merge(existing, updateBlogDto);
    const saved = await this.blogRepository.save(existing);
    return { message: 'Blog updated successfully', blog: saved };
  }

  findAll() {
    return this.blogRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const convertedId = String(id);
    const blog = await this.blogRepository.findOne({
      where: { id: convertedId },
    });
    if (!blog) throw new NotFoundException('Blog not found');
    return blog;
  }

  async remove(id: string) {
    const convertedId = String(id);
    const blog = await this.blogRepository.findOne({
      where: { id: convertedId },
    });
    if (!blog) throw new NotFoundException('Blog not found');
    await this.blogRepository.remove(blog);
    return { message: 'Blog deleted successfully' };
  }
}
